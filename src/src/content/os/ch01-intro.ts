import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: What an OS is ───────────────────────── */
const whatIsAnOs: Lesson = {
  id: 'os-what-is-an-os',
  title: 'What Is an Operating System?',
  minutes: 9,
  level: 'Beginner',
  summary: 'The operating system is the program that runs all the other programs and shares the computer’s parts between them.',
  bigIdea: 'An operating system is like the manager of a busy restaurant: the apps are the customers, the hardware is the kitchen, and the manager makes sure everyone is served fairly and safely.',
  learn: [
    'Why a computer needs an operating system at all',
    'How the OS shares the CPU, memory and disk between apps',
    'The difference between the kernel and normal programs',
    'How typing a key reaches your app and the screen',
    'The OSes you already use: Windows, Linux, macOS, Android and iOS',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'browser', kind: 'app', x: 160, y: 70, label: 'Browser', info: 'A normal program. It cannot touch the hardware itself; it asks the OS.' },
      { id: 'game', kind: 'app', x: 400, y: 70, label: 'Game', info: 'Wants lots of CPU and GPU time, but must share with everyone else.' },
      { id: 'music', kind: 'app', x: 640, y: 70, label: 'Music app', info: 'Reads song files from the disk and sends sound out, all through the OS.' },
      { id: 'kernel', kind: 'kernel', x: 400, y: 220, label: 'Operating system', sub: 'kernel', info: 'The kernel is the core of the OS. It is the only software allowed to control the hardware directly.' },
      { id: 'cpu', kind: 'cpu', x: 100, y: 370, label: 'CPU', info: 'The processor: it runs instructions, one program at a time per core.' },
      { id: 'ram', kind: 'ram', x: 250, y: 370, label: 'RAM', info: 'Fast, temporary memory. Everything running lives here. It is wiped when power goes off.' },
      { id: 'disk', kind: 'disk', x: 400, y: 370, label: 'Disk', sub: 'SSD', info: 'Slow but permanent storage for files and programs.' },
      { id: 'kbd', kind: 'keyboard', x: 550, y: 370, label: 'Keyboard', info: 'An input device. Each key press raises an interrupt that the kernel handles.' },
      { id: 'screen', kind: 'gpu', x: 700, y: 370, label: 'Screen', sub: 'GPU', info: 'The graphics card draws pixels; the OS decides which app owns which window.' },
    ],
    links: [
      { from: 'browser', to: 'kernel' },
      { from: 'game', to: 'kernel' },
      { from: 'music', to: 'kernel' },
      { from: 'kernel', to: 'cpu' },
      { from: 'kernel', to: 'ram' },
      { from: 'kernel', to: 'disk' },
      { from: 'kernel', to: 'kbd' },
      { from: 'kernel', to: 'screen' },
    ],
  },
  steps: [
    {
      label: 'The mess',
      tag: 'problem',
      title: 'Lots of apps, one set of parts',
      body:
        'Your computer runs many apps at once: a browser, a game, a music player. But it has only one set of parts: one **CPU** (the brain that runs instructions), one memory and one disk. If every app grabbed the parts whenever it liked, they would crash into each other. Someone has to be in charge.',
      analogy: 'Imagine a restaurant with no manager. Every customer runs into the kitchen and grabs the stove. Food burns, and nobody gets served.',
      deeper:
        'Hardware is a shared, finite resource: a few CPU cores, a fixed amount of RAM, one storage controller, a handful of devices. Without a coordinating layer, every program would need its own device drivers, its own memory allocator and its own rules for sharing, and one buggy program could overwrite another’s data or lock up the machine.\n\nEarly computers worked this way: one program owned the whole machine at a time. Running many programs safely at once is the job of the **operating system**.',
      scene: {
        hide: ['kernel'],
        active: ['browser', 'game', 'music'],
        notes: [{ at: 'game', text: 'Who gets the CPU?\nWho gets the disk?', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'The OS',
      tag: 'concept',
      title: 'The OS sits in the middle',
      body:
        'The **operating system** (OS) is the program that sits between your apps and the hardware. Apps never talk to the parts directly. They ask the OS, and the OS does the job for them. Its most important part is the **kernel** (the boss part of the OS that controls the hardware).',
      analogy: 'It’s like a restaurant manager. Customers never walk into the kitchen. They ask the manager, and the manager tells the kitchen what to cook.',
      deeper:
        'An OS has two main roles: an **extended machine** that hides ugly hardware details behind clean abstractions (files, processes, sockets, windows), and a **resource manager** that multiplexes the hardware between programs in time (CPU) and space (memory, disk).\n\nThe **kernel** is the privileged core that is always resident in memory. The full OS also ships user-space parts: shells, system services, libraries, the desktop.',
      callout: { kind: 'key', text: 'Apps ask. The OS decides. The hardware does the work.' },
      scene: { active: ['kernel'] },
    },
    {
      label: 'Hardware',
      tag: 'concept',
      title: 'The OS drives the hardware for you',
      body:
        'When the music app wants a song, it just says “open the file song.mp3”. It has no idea how the disk works inside. The OS knows. It uses small helper programs called **drivers** (code that knows how to talk to one kind of device) to fetch the song and hand it back.',
      analogy: 'Think of ordering “pasta, please”. You don’t need to know how the oven works. The manager passes your order to the cooks, and the plate comes back.',
      deeper:
        'Apps use portable abstractions such as `open("song.mp3")` and `read(fd, buf, n)`. The kernel translates those into file-system lookups, block requests and finally commands to a **device driver**, which programs the disk controller (NVMe, SATA, USB…).\n\nBecause of this layering the same app binary works on an SSD, a hard disk or a network drive: only the driver changes.',
      scene: {
        active: ['music', 'disk'],
        hot: ['music-kernel', 'kernel-disk'],
        packets: [
          { path: ['music', 'kernel', 'disk'], label: 'open song.mp3', tone: 'req' },
          { path: ['disk', 'kernel', 'music'], label: 'song data', tone: 'data', delay: 2.4 },
        ],
      },
    },
    {
      label: 'CPU time',
      tag: 'concept',
      title: 'Taking turns on the CPU',
      body:
        'A CPU core can only run one app at a time. So the OS gives each app a tiny turn, maybe 10 milliseconds, then switches to the next. It switches so fast that all your apps seem to run together. This sharing of turns is called **scheduling**.',
      analogy: 'It’s like one chef cooking for three tables. A minute on table one’s soup, a minute on table two’s pizza, and round again. Every table sees its food getting closer.',
      deeper:
        'The kernel **scheduler** time-slices each core between runnable threads, typically every few milliseconds, triggered by a hardware timer interrupt. Linux uses the EEVDF scheduler (successor to CFS since 6.6); Windows uses a priority-based preemptive scheduler.\n\nWith 8 cores you get true parallelism for 8 threads; beyond that, the OS creates the illusion of more by switching rapidly. You will see the details in the Scheduling chapter.',
      callout: { kind: 'tip', text: 'Open Task Manager (Windows) or `top` (Linux/macOS) to see how much CPU each app is using right now.' },
      scene: {
        active: ['cpu'],
        hot: ['kernel-cpu'],
        packets: [
          { path: ['browser', 'kernel', 'cpu'], label: 'turn 1', tone: 'req' },
          { path: ['game', 'kernel', 'cpu'], label: 'turn 2', tone: 'ctrl', delay: 1.2 },
          { path: ['music', 'kernel', 'cpu'], label: 'turn 3', tone: 'data', delay: 2.4 },
        ],
      },
    },
    {
      label: 'Memory',
      tag: 'concept',
      title: 'Everyone gets their own space',
      body:
        '**RAM** (the computer’s fast, short-term memory) is shared too. The OS gives each app its own private area. The game can’t peek into the browser’s area, and the browser can’t scribble on the game’s. If an app crashes, the others keep running.',
      analogy: 'Imagine the manager giving each table its own corner of the dining room. Your food stays on your table, and a spilled drink at the next table doesn’t ruin your dinner.',
      deeper:
        'The kernel gives each process its own **virtual address space** and uses the CPU’s MMU and page tables to map it onto physical RAM. One process simply has no address that points into another process’s memory, so a stray pointer causes a crash (segmentation fault / access violation) only in the faulty process.\n\nThe kernel also tracks free memory and can push rarely used pages to disk (swap). Check with `free -h` on Linux or the Memory tab in Task Manager.',
      scene: {
        active: ['ram'],
        hot: ['kernel-ram'],
        packets: [
          { path: ['game', 'kernel', 'ram'], label: 'need 2 GB', tone: 'req' },
          { path: ['browser', 'kernel', 'ram'], label: 'need 1 GB', tone: 'req', delay: 1.4 },
        ],
        notes: [{ at: 'ram', text: 'Each app gets\nits own area', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Kernel vs apps',
      tag: 'concept',
      title: 'Two kinds of software',
      body:
        'Software on your computer lives in two places. **User space** is where normal apps run, with limited powers. **Kernel space** is where the kernel runs, with full power over the hardware. Apps that misbehave can be stopped. The kernel can’t be stopped by an app.',
      analogy: 'It’s like the restaurant’s dining room and the staff-only kitchen. Customers stay in the dining room. Only staff go behind the kitchen door.',
      deeper:
        'The CPU itself enforces this split with **privilege levels**: kernel code runs in a privileged mode (ring 0 on x86, EL1 on ARM) and may execute any instruction and touch any memory; user programs run unprivileged (ring 3 / EL0).\n\nUser programs include not just apps but also shells, daemons and services (`systemd`, `sshd`, Windows services). They all request kernel work through **system calls**, covered later in this chapter.',
      callout: { kind: 'key', text: 'The kernel is the part of the OS with full power. Everything else, even system tools, runs in user space.' },
      scene: {
        zones: [
          { label: 'User space', x: 70, y: 15, w: 660, h: 125, tone: 'req' },
          { label: 'Kernel space', x: 250, y: 168, w: 300, h: 112, tone: 'ctrl' },
          { label: 'Hardware', x: 40, y: 318, w: 720, h: 116, tone: 'data' },
        ],
        active: ['kernel'],
      },
    },
    {
      label: 'Input',
      tag: 'example',
      title: 'From a key press to the screen',
      body:
        'Press the letter **A** in your browser. The keyboard taps the OS on the shoulder: “a key was pressed!” The OS works out which app is in front and gives the A to the browser. The browser asks the OS to draw the A, and the OS sends it to the screen.',
      analogy: 'It’s like a customer waving at the manager. The manager takes the request to the right table, then sends a waiter out with the plate.',
      deeper:
        'A key press makes the keyboard controller raise an **interrupt**. The kernel’s interrupt handler reads the scan code, the input subsystem turns it into a key event, and the window system (the Windows desktop, or Wayland/X11 on Linux) delivers it to the focused window.\n\nThe browser updates its page, then hands a new frame to the compositor, which uses the GPU driver to display it. All of that typically happens in well under 20 ms.',
      scene: {
        active: ['kbd', 'browser', 'screen'],
        hot: ['kernel-kbd', 'browser-kernel', 'kernel-screen'],
        packets: [
          { path: ['kbd', 'kernel', 'browser'], label: 'key A', tone: 'ctrl' },
          { path: ['browser', 'kernel', 'screen'], label: 'draw A', tone: 'res', delay: 2.6 },
        ],
      },
    },
    {
      label: 'Examples',
      tag: 'example',
      title: 'OSes you already know',
      body:
        'You use operating systems every day. **Windows** runs most PCs. **macOS** runs Macs. **Linux** runs most web servers, supercomputers and smart TVs. **Android** (built on Linux) runs most phones. **iOS** runs iPhones. They look different, but they all do the same job: manage the parts and run the apps.',
      analogy: 'Think of different restaurant chains. The menus and decorations differ, but every one of them has a manager doing the same job.',
      deeper:
        '- **Windows**: NT kernel (hybrid), dominant on desktops.\n- **Linux**: monolithic kernel used in distributions such as Ubuntu, Debian, Fedora; runs nearly all cloud servers and all of the TOP500 supercomputers.\n- **macOS / iOS**: the XNU hybrid kernel (Mach + BSD) under Darwin.\n- **Android**: Linux kernel plus the Android runtime and its own user space.\n\nAll of them provide processes, virtual memory, file systems, networking and device drivers. Most follow or borrow from POSIX, except Windows, which has its own Win32/NT API.',
      callout: { kind: 'tip', text: 'Linux is free and open source. Anyone can read its code, which is why we use it as the main example in this course.' },
      scene: {
        hide: ['game', 'music'],
        active: ['kernel'],
        tables: [
          {
            title: 'Popular operating systems',
            cols: ['OS', 'Runs on', 'Kernel'],
            rows: [
              ['Windows', 'PCs, laptops', 'NT'],
              ['macOS', 'Macs', 'XNU'],
              ['Linux', 'Servers, cloud', 'Linux'],
              ['Android', 'Most phones', 'Linux'],
              ['iOS', 'iPhones', 'XNU'],
            ],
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
        '- The OS sits between your apps and the hardware.\n- It shares the CPU by giving apps quick turns.\n- It gives each app its own private memory.\n- The **kernel** is the powerful core. Apps live in **user space**.\n- Windows, macOS, Linux, Android and iOS all do this same job.',
      deeper:
        '- The OS is both an **abstraction layer** (files, processes, sockets) and a **resource manager** (CPU, memory, devices).\n- CPU time is multiplexed by the scheduler; memory is isolated per process with virtual memory.\n- Devices are driven by kernel drivers; apps reach them only through system calls.\n- Kernel space runs privileged; user space does not.\n\nTry it: `uname -a` (Linux/macOS) or `winver` (Windows) shows your OS and kernel version.',
      scene: { active: ['browser', 'game', 'music', 'kernel', 'cpu', 'ram', 'disk', 'kbd', 'screen'] },
    },
  ],
  devNotes: [
    'Everything your code does that touches the outside world (files, network, time, memory from the OS) ends up as a request to the kernel. Knowing that explains most performance and permission problems.',
    'Write against portable abstractions (POSIX, your language’s standard library) and keep OS-specific calls behind a small interface if you need to support Windows and Linux.',
    'Learn the basic inspection tools: `top`/`htop`, `ps`, `free -h`, `df -h` on Linux; Task Manager, Resource Monitor and `tasklist` on Windows; Activity Monitor on macOS.',
    'Containers share the host’s kernel. A Linux container on a Mac or Windows laptop actually runs inside a small Linux VM.',
  ],
  interview: [
    {
      q: 'What are the main responsibilities of an operating system?',
      a: 'It manages **processes** (creation, scheduling, termination), **memory** (allocation, isolation via virtual memory), **storage** (file systems), **devices** (drivers, interrupts, I/O), and **security** (users, permissions, isolation). It also provides abstractions so programs don’t deal with raw hardware, exposed through system calls.',
    },
    {
      q: 'What is the difference between the kernel and the operating system?',
      a: 'The **kernel** is the privileged core that runs in kernel mode: scheduler, memory manager, drivers, file systems, networking stack. The **operating system** is the kernel plus user-space components such as the C library, init system, shell, utilities and often a GUI. Linux is strictly a kernel; Ubuntu or Android is an OS built on it.',
    },
    {
      q: 'If a user program crashes, why doesn’t the whole computer crash?',
      a: 'Each process runs in its own virtual address space in user mode. The MMU blocks it from touching other processes’ memory or the kernel, and privileged instructions trap. When it faults, the kernel just terminates that process (SIGSEGV on Linux) and reclaims its resources. A bug in kernel-mode code, such as a faulty driver, can crash the whole system (kernel panic / blue screen).',
    },
  ],
  pitfalls: [
    'Thinking “Linux” means a full desktop OS. Linux is the kernel; distributions add everything else.',
    'Assuming more open apps always means slower apps. Idle apps use almost no CPU; memory pressure and swapping are the usual culprits.',
    'Believing apps talk to hardware directly. Even games go through drivers and graphics APIs managed by the OS.',
  ],
};

/* ───────────────────────── Lesson: Boot process ───────────────────────── */
const bootProcess: Lesson = {
  id: 'os-boot-process',
  title: 'How a Computer Boots',
  minutes: 9,
  level: 'Beginner',
  summary: 'From the power button to the login screen, a computer wakes up in a chain where each small program starts a bigger one.',
  bigIdea: 'Booting is like a relay race: each runner (firmware, bootloader, kernel, init) runs their part and hands the baton to the next.',
  learn: [
    'What happens the moment you press the power button',
    'What firmware (BIOS/UEFI) and the power-on self-test do',
    'How the bootloader finds and loads the kernel',
    'How init/systemd starts all the background services',
    'Why booting can be slow, and how it is made fast and safe',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'fw', label: 'Firmware (UEFI)', kind: 'cpu' },
      { id: 'boot', label: 'Bootloader', kind: 'disk' },
      { id: 'kern', label: 'Kernel', kind: 'kernel' },
      { id: 'init', label: 'init / systemd', kind: 'process' },
    ],
    messages: [
      { from: 'fw', to: 'fw', label: 'Power on', tone: 'ctrl', note: true },
      { from: 'fw', to: 'boot', label: 'POST: check the hardware', tone: 'ok', note: true },
      { from: 'fw', to: 'boot', label: 'Load bootloader', tone: 'req', detail: 'Read from the EFI System Partition' },
      { from: 'boot', to: 'kern', label: 'Boot menu: pick an OS', tone: 'ctrl', note: true },
      { from: 'boot', to: 'kern', label: 'Load kernel + initramfs', tone: 'req', detail: 'Copy into RAM, then jump to it' },
      { from: 'kern', to: 'init', label: 'Set up memory, CPUs, drivers', tone: 'data', note: true },
      { from: 'kern', to: 'init', label: 'Start PID 1', tone: 'req', detail: 'The very first user process' },
      { from: 'init', to: 'kern', label: 'Mount disks, start services', tone: 'data', note: true },
      { from: 'init', to: 'kern', label: 'Login screen ready', tone: 'ok', detail: 'Display manager / logon UI' },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Waking up with an empty memory',
      body:
        'When the computer is off, its fast memory (**RAM**) is completely empty. The OS is sitting on the disk, but the CPU doesn’t know how to read a disk yet. So how does anything start? The trick is a chain of programs. Each one is small and starts a bigger one.',
      analogy: 'It’s like a relay race. No single runner does the whole track. Each runs a short part, then passes the baton.',
      deeper:
        'RAM is volatile, so at power-on there is no OS in memory. The CPU can only execute instructions from a fixed address it is wired to start at (the **reset vector**), which maps to firmware stored in flash memory on the motherboard.\n\nThat firmware is just enough software to initialise hardware and load a slightly larger program from storage, which loads the kernel, which starts user space. This staged process is called **bootstrapping**, “pulling yourself up by your bootstraps”, hence “booting”.',
      scene: { upTo: 0 },
    },
    {
      label: 'Power on',
      tag: 'concept',
      title: 'The firmware runs first',
      body:
        'You press the power button. The CPU wakes up and runs a small built-in program called **firmware**. It lives on a chip on the motherboard, not on the disk, so it’s always there. On older PCs it was called **BIOS**. Today it is **UEFI**, a newer and smarter version.',
      analogy: 'The first runner is already standing on the track when the starting gun fires. They don’t need to be fetched from anywhere.',
      deeper:
        'On power-on the CPU starts at the reset vector and executes firmware from SPI flash. Legacy **BIOS** (1981 onward) ran in 16-bit real mode and loaded a 512-byte Master Boot Record. Modern **UEFI** firmware runs in 32/64-bit mode, understands GPT partition tables and FAT file systems, and loads `.efi` executables directly.\n\nVirtually all PCs since about 2012 use UEFI; Windows 11 requires it. Phones and many ARM boards use their own boot ROM plus a chain such as U-Boot.',
      callout: { kind: 'tip', text: 'You can usually enter the firmware setup by pressing F2, F12, Del or Esc right after power-on.' },
      scene: { upTo: 1 },
    },
    {
      label: 'POST',
      tag: 'concept',
      title: 'A quick health check',
      body:
        'Next comes the **POST** (power-on self-test). The firmware quickly checks the important parts: Is the memory working? Is there a CPU, a keyboard, a disk? If something is badly wrong, it stops and beeps or flashes a light. If all is fine, it moves on.',
      analogy: 'Before the race, the runner checks their shoes are tied and the track is clear. Only then do they start running.',
      deeper:
        'POST initialises and tests the CPU, memory controller and RAM (memory training on DDR5 can take seconds on the first boot), enumerates PCIe devices, initialises the GPU so something appears on screen, and detects storage and USB.\n\nFailures are reported as **beep codes** or motherboard debug LEDs, since there may be no working display yet. After POST the firmware checks its **boot order** (stored in NVRAM) to decide which device to boot from.',
      scene: { upTo: 2 },
    },
    {
      label: 'Bootloader',
      tag: 'technique',
      title: 'Handing over to the bootloader',
      body:
        'The firmware now looks at the disk and finds a small program called the **bootloader**. Its job is to find the OS and start it. On Linux it is usually **GRUB**. On Windows it is the **Windows Boot Manager**. The firmware copies it into memory and lets it run.',
      analogy: 'The first runner passes the baton to the second runner, who knows exactly where the finish area is.',
      deeper:
        'UEFI reads the **EFI System Partition** (a small FAT32 partition) and runs a boot entry such as `\\EFI\\ubuntu\\shimx64.efi` → `grubx64.efi`, or `\\EFI\\Microsoft\\Boot\\bootmgfw.efi`. Other bootloaders include systemd-boot and, on Macs, iBoot.\n\nWith legacy BIOS, the firmware instead loaded the first 512 bytes of the disk (the MBR), which chained to the rest of the loader. List UEFI entries on Linux with `efibootmgr -v`, or `bcdedit /enum firmware` on Windows.',
      scene: { upTo: 3 },
    },
    {
      label: 'Menu',
      tag: 'example',
      title: 'Choosing which OS to start',
      body:
        'Some computers have two OSes, like Windows and Linux. The bootloader can show a small menu so you can pick one. Most of the time it just waits a few seconds and starts the usual one. It then finds the **kernel** (the core of the OS) on the disk.',
      analogy: 'Imagine the runner reaching a fork in the track with signs: “Windows this way, Linux that way.” They follow the one you choose.',
      deeper:
        'GRUB reads `/boot/grub/grub.cfg` to build its menu: kernel image path (`/boot/vmlinuz-6.x`), initramfs, and the **kernel command line** (e.g. `root=UUID=… quiet splash`). Windows Boot Manager reads the BCD store.\n\nThe menu is also where you pick a recovery or older kernel if a new one fails to boot, which is why distributions keep the previous one or two kernels installed.',
      scene: { upTo: 4 },
    },
    {
      label: 'Kernel',
      tag: 'technique',
      title: 'The kernel takes charge',
      body:
        'The bootloader copies the kernel into memory and jumps to it. Now the kernel is the boss. It sets up the memory, wakes up all the CPU cores and starts the **drivers** (helpers that know how to talk to each device). It also finds the main disk where all the files live.',
      analogy: 'The third runner is the team captain. They take the baton and get the whole team organised before the final stretch.',
      deeper:
        'The bootloader loads the compressed kernel (`vmlinuz`) and an **initramfs** (a tiny temporary root file system with the drivers needed to reach the real root disk, e.g. NVMe, LVM, LUKS encryption). The kernel decompresses itself, sets up page tables, brings up the other cores (SMP), initialises the scheduler and memory allocator, probes devices and loads drivers.\n\nIt then mounts the real root file system. `dmesg` or `journalctl -k` shows these kernel boot messages.',
      scene: { upTo: 6 },
    },
    {
      label: 'init',
      tag: 'concept',
      title: 'The very first process',
      body:
        'The kernel now starts the first normal program. It is called **init**, and on most Linux systems today it is **systemd**. It gets process number 1. Every other program on your computer is started by it, or by something it started. It is the great-great-grandparent of all programs.',
      analogy: 'The last runner is the one who sets up the finish line: the banners, the music and the snack tables.',
      deeper:
        'The kernel executes `/sbin/init` as **PID 1**, the ancestor of every user-space process. On most distributions that is **systemd**; alternatives include OpenRC, runit and BusyBox init. On Windows the equivalent chain is `smss.exe` → `wininit.exe` → `services.exe`; on macOS it is `launchd`.\n\nIf PID 1 ever exits, the Linux kernel panics. `ps -p 1` or `pstree -p` shows it at the root of the process tree.',
      callout: { kind: 'key', text: 'Every program on Linux traces back to process number 1.' },
      scene: { upTo: 7 },
    },
    {
      label: 'Login',
      tag: 'technique',
      title: 'Services start and the login screen appears',
      body:
        'systemd now starts lots of background helpers called **services**: networking, sound, printing and more. Many start at the same time to save time. Finally it shows the **login screen**. You type your password, and your desktop appears. The relay race is finished!',
      analogy: 'The finish line is ready. The banners go up, the music starts, and the crowd (you) is let in.',
      deeper:
        'systemd reads unit files, builds a dependency graph and starts units in parallel up to a **target** such as `multi-user.target` or `graphical.target`. It mounts file systems from `/etc/fstab`, brings up networking, starts `sshd`, `cron` and a display manager (GDM, SDDM), which shows the graphical login.\n\nMeasure your boot with `systemd-analyze` and `systemd-analyze blame`. On Windows, use Event Viewer or `msconfig` / Task Manager’s Startup tab.',
      scene: { upTo: 9 },
    },
    {
      label: 'Fast & safe',
      tag: 'tradeoff',
      title: 'Making boot fast and safe',
      body:
        'Two worries: speed and safety. To be fast, the computer can skip checks, or save its memory to disk and reload it instead of booting from scratch. To be safe, **Secure Boot** checks that each program in the chain has a trusted signature. That stops bad software from sneaking in before the OS starts.',
      analogy: 'It’s like checking each runner’s team badge before they get the baton. An impostor can’t join the race halfway.',
      deeper:
        '**Secure Boot** (UEFI) verifies signatures along the chain: firmware → shim/bootloader → kernel (and on Linux, signed kernel modules). **Measured boot** with a TPM records hashes of each stage so BitLocker or LUKS can refuse to unlock if anything changed.\n\nFor speed: **Fast Startup** on Windows is a partial hibernation of the kernel session; UEFI “fast boot” skips some POST steps; systemd parallelises services. Bootkits target exactly this early chain, which is why its integrity matters.',
      callout: { kind: 'warn', text: 'A program that sneaks in before the OS starts is very hard to remove. That is why Secure Boot checks every step.' },
      scene: { upTo: 9, hi: [2, 4, 6] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Power on: the **firmware** (BIOS/UEFI) runs from a chip.\n- **POST** checks the hardware.\n- The **bootloader** (GRUB, Windows Boot Manager) loads the kernel.\n- The **kernel** sets up memory and drivers.\n- **init/systemd** (process 1) starts services and the login screen.',
      deeper:
        '- Reset vector → UEFI firmware → POST → boot entry on the ESP.\n- Bootloader (GRUB / systemd-boot / bootmgr) loads kernel + initramfs and passes the command line.\n- Kernel initialises memory, SMP, drivers, mounts root.\n- PID 1 (`systemd`, `launchd`, `smss.exe` chain) brings up services to the target.\n- Secure Boot + TPM protect the chain.\n\nTry it: `systemd-analyze critical-chain`.',
      scene: { upTo: 9 },
    },
  ],
  devNotes: [
    'Use `systemd-analyze blame` and `critical-chain` to find slow services; a service that waits on `network-online.target` often delays boot.',
    'Write your own long-running services as systemd units (`Restart=on-failure`, `After=`, `Wants=`) instead of `nohup` scripts or `rc.local`.',
    'Kernel boot logs (`dmesg`, `journalctl -b -k`) are the first place to look when hardware or drivers misbehave.',
    'In containers, your app may be PID 1 itself. PID 1 must reap zombies and handle SIGTERM, so use `tini` or `docker run --init`.',
  ],
  interview: [
    {
      q: 'Walk through the boot process of a modern Linux machine.',
      a: 'Power-on runs UEFI firmware from flash, which performs POST and reads the boot order from NVRAM. It loads a bootloader (shim + GRUB) from the EFI System Partition. GRUB loads the kernel and initramfs with a command line. The kernel initialises memory, CPUs and drivers, uses the initramfs to reach and mount the real root file system, then executes `/sbin/init` (systemd) as PID 1, which starts services up to the default target and the login manager.',
    },
    {
      q: 'What is the difference between BIOS and UEFI?',
      a: 'BIOS is the legacy firmware: 16-bit real mode, boots from the 512-byte MBR, limited to MBR partitioning (2 TB disks, 4 primary partitions). UEFI is a modern firmware specification: 32/64-bit, understands GPT and FAT, loads EFI executables from the ESP, supports Secure Boot, network boot and a richer pre-boot environment. Modern PCs use UEFI.',
    },
    {
      q: 'What is an initramfs and why is it needed?',
      a: 'An initramfs is a small compressed file system loaded into RAM by the bootloader alongside the kernel. It contains the drivers and tools needed to find and mount the real root file system, such as storage drivers, LVM, RAID or LUKS decryption. That keeps the kernel generic: it doesn’t need every possible driver built in. After mounting root, it switches to the real init.',
    },
  ],
  pitfalls: [
    'Mixing up BIOS/legacy and UEFI install modes; a disk installed in one mode often won’t boot in the other.',
    'Assuming “Shut down” on Windows does a full cold boot. With Fast Startup it hibernates the kernel; “Restart” does a full boot.',
    'Disabling Secure Boot permanently to get one unsigned driver working, instead of enrolling a key (MOK).',
  ],
};

/* ───────────────────────── Lesson: Kernel vs user mode ───────────────────────── */
const kernelUserMode: Lesson = {
  id: 'os-kernel-user-mode',
  title: 'Kernel Mode vs User Mode',
  minutes: 10,
  level: 'Beginner',
  summary: 'The CPU has a safe mode for apps and a powerful mode for the kernel, so one buggy app can’t wreck the whole computer.',
  bigIdea: 'A computer is like a bank: customers (apps) wait in the lobby, only staff (the kernel) may enter the vault (the hardware), and the counter window is how you ask.',
  learn: [
    'Why apps aren’t allowed to touch the hardware directly',
    'What user mode and kernel mode are',
    'What CPU privilege rings are',
    'How an app asks the kernel for help',
    'Monolithic, micro- and hybrid kernels, and their trade-offs',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'app', x: 160, y: 80, label: 'Your app', info: 'Runs in user mode. Can compute freely, but must ask the kernel for anything involving hardware.' },
      { id: 'browser', kind: 'app', x: 400, y: 80, label: 'Browser', info: 'Another user-mode program with its own private memory.' },
      { id: 'buggy', kind: 'app', x: 640, y: 80, label: 'Buggy app', info: 'A program with a bug (or malware) that tries to touch memory it doesn’t own.' },
      { id: 'drv', kind: 'kernel', x: 160, y: 230, label: 'Drivers', sub: 'disk, network…', info: 'Code that talks to a specific device. In a monolithic kernel it runs inside the kernel.' },
      { id: 'kernel', kind: 'kernel', x: 400, y: 230, label: 'Kernel', sub: 'ring 0', info: 'Runs with full privileges: any instruction, any memory, any device.' },
      { id: 'disk', kind: 'disk', x: 160, y: 370, label: 'Disk', info: 'Only the kernel (through a driver) may send it commands.' },
      { id: 'cpu', kind: 'cpu', x: 400, y: 370, label: 'CPU', sub: 'mode bit', info: 'The CPU tracks its current privilege level and refuses privileged instructions in user mode.' },
      { id: 'ram', kind: 'ram', x: 640, y: 370, label: 'RAM', info: 'Memory protection hardware (the MMU) decides which addresses each mode may touch.' },
    ],
    links: [
      { from: 'app', to: 'kernel' },
      { from: 'browser', to: 'kernel' },
      { from: 'buggy', to: 'kernel' },
      { from: 'kernel', to: 'drv' },
      { from: 'drv', to: 'disk' },
      { from: 'kernel', to: 'cpu' },
      { from: 'kernel', to: 'ram' },
      { from: 'buggy', to: 'ram', dashed: true, label: 'direct?' },
    ],
  },
  steps: [
    {
      label: 'Danger',
      tag: 'problem',
      title: 'What if any app could touch anything?',
      body:
        'Imagine any app could control the hardware directly. A buggy app could write over another app’s memory. A bad app could read your passwords or wipe the whole disk. One mistake could freeze the whole computer. We need a rule: apps must not touch the hardware themselves.',
      analogy: 'Imagine a bank where any customer could walk into the vault. One clumsy or sneaky person could mess up everyone’s money.',
      deeper:
        'Early systems like MS-DOS and classic Mac OS had no hardware protection: any program could write anywhere in memory or reprogram devices, so a single bad pointer could crash the machine and malware had free rein.\n\nProtection must be enforced by **hardware**, because software rules can be ignored by the very program you’re trying to restrain. Modern CPUs provide privilege levels and memory protection for exactly this.',
      scene: {
        active: ['buggy'],
        packets: [{ path: ['buggy', 'ram'], label: 'overwrite!', tone: 'bad' }],
        notes: [{ at: 'ram', text: 'Oops: another app’s\nmemory is ruined', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Two modes',
      tag: 'concept',
      title: 'User mode and kernel mode',
      body:
        'So the CPU has two modes. In **user mode**, a program can do maths and use its own memory, but nothing else. In **kernel mode**, code can do anything. Apps always run in user mode. Only the **kernel** (the boss part of the OS) runs in kernel mode.',
      analogy: 'It’s like the bank lobby and the staff area. Customers can fill in forms in the lobby. Only staff with a key card can go behind the counter.',
      deeper:
        'The CPU keeps the current privilege level in a register (on x86 the **CPL** in the code segment; on ARM the **exception level**). In user mode, privileged instructions such as disabling interrupts, changing page tables or doing port I/O cause a fault.\n\nPage-table entries carry a user/supervisor bit, so kernel memory is mapped but inaccessible from user mode. Switching to kernel mode is only possible through controlled entry points: system calls, interrupts and exceptions.',
      callout: { kind: 'key', text: 'Apps run in user mode. The kernel runs in kernel mode. The CPU itself enforces the difference.' },
      scene: {
        zones: [
          { label: 'User mode', x: 90, y: 20, w: 620, h: 120, tone: 'req' },
          { label: 'Kernel mode', x: 90, y: 172, w: 400, h: 112, tone: 'ctrl' },
        ],
        active: ['kernel', 'drv'],
      },
    },
    {
      label: 'Rings',
      tag: 'concept',
      title: 'Privilege rings',
      body:
        'Intel and AMD chips describe these modes as **rings**, numbered 0 to 3. Ring 0, in the middle, has the most power: that’s the kernel. Ring 3, on the outside, has the least: that’s your apps. Rings 1 and 2 exist but are almost never used.',
      analogy: 'Think of the bank’s rooms like an onion. The vault is in the centre (ring 0), the public lobby on the outside (ring 3). The closer to the centre, the fewer people allowed in.',
      deeper:
        'x86 defines four rings; mainstream OSes use only **ring 0** (kernel) and **ring 3** (user). Virtualisation added a hypervisor mode, often nicknamed “ring −1” (Intel VT-x root mode, AMD-V). System Management Mode is sometimes called “ring −2”.\n\nARM uses **exception levels**: EL0 user, EL1 kernel, EL2 hypervisor, EL3 secure monitor. RISC-V has U, S and M modes. Same idea everywhere: a small trusted core with full privilege.',
      scene: {
        hide: ['browser', 'buggy'],
        active: ['kernel'],
        tables: [
          {
            title: 'x86 privilege rings',
            cols: ['Ring', 'Who runs there'],
            rows: [
              ['−1', 'Hypervisor (VMs)'],
              ['0', 'Kernel, drivers'],
              ['1–2', 'Unused today'],
              ['3', 'Your apps'],
            ],
            hi: [1, 3],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Blocked',
      tag: 'concept',
      title: 'The CPU says no',
      body:
        'Now the buggy app tries to write into memory that isn’t its own. The CPU checks and refuses. It stops the app and tells the kernel. The kernel closes the buggy app with an error. Everything else keeps running happily. One broken app can’t break the whole computer.',
      analogy: 'A customer tries to sneak into the vault. The locked door stops them, the alarm rings, and the guard walks them out. The bank stays open for everyone else.',
      deeper:
        'An illegal access makes the MMU raise a **page fault** (or a general-protection fault for privileged instructions). The CPU switches to kernel mode and jumps to the kernel’s fault handler. The kernel sees the address isn’t valid for that process and sends it **SIGSEGV** (“segmentation fault”) on Linux, or raises an access violation (`0xC0000005`) on Windows.\n\nThe process dies, its resources are freed, and other processes are unaffected.',
      scene: {
        active: ['buggy', 'cpu'],
        packets: [
          { path: ['buggy', 'ram'], label: 'write!', tone: 'bad', lost: true },
          { path: ['kernel', 'buggy'], label: 'SIGSEGV', tone: 'bad', delay: 1.6 },
        ],
        notes: [{ at: 'buggy', text: 'Segmentation fault:\napp is stopped', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Asking',
      tag: 'technique',
      title: 'Asking the kernel nicely',
      body:
        'So how does your app save a file? It asks the kernel. This request is called a **system call** (a way for an app to ask the kernel to do something for it). The kernel checks that you’re allowed, does the work with its driver, and hands back the result.',
      analogy: 'You don’t walk into the vault. You go to the counter window and fill in a form. The cashier checks your ID, fetches your money and passes it through the window.',
      deeper:
        'System calls are the only legal door into the kernel for a user program. The kernel validates every argument (is this file descriptor yours? is this buffer in your address space? do your permissions allow it?) before acting, because user input is untrusted.\n\nThe kernel then calls the file system and the block driver, which programs the device. The result (bytes written, or an error code) is returned to user mode.',
      scene: {
        active: ['app', 'disk'],
        hot: ['app-kernel', 'kernel-drv', 'drv-disk'],
        packets: [
          { path: ['app', 'kernel', 'drv', 'disk'], label: 'save file', tone: 'req' },
          { path: ['disk', 'drv', 'kernel', 'app'], label: 'done', tone: 'res', delay: 3.6 },
        ],
      },
    },
    {
      label: 'Switch',
      tag: 'concept',
      title: 'Switching modes, back and forth',
      body:
        'When your app makes a system call, the CPU switches from user mode to kernel mode. The kernel does the job. Then the CPU switches back to user mode before your app continues. This happens thousands of times every second, and you never notice.',
      analogy: 'It’s like the cashier stepping into the back room for your money and stepping back out. You stay in the lobby the whole time.',
      deeper:
        'The switch uses special instructions: `syscall`/`sysret` on x86-64, `svc`/`eret` on ARM64. On entry the CPU saves the user instruction pointer and flags, switches to the kernel stack and raises the privilege level; on exit it restores them and drops back to user mode.\n\nInterrupts from devices and exceptions such as page faults use the same mechanism. A mode switch is much cheaper than a full **context switch** between processes, but not free.',
      scene: {
        active: ['app', 'kernel', 'cpu'],
        hot: ['app-kernel', 'kernel-cpu'],
        packets: [
          { path: ['app', 'kernel'], label: 'enter kernel', tone: 'ctrl' },
          { path: ['kernel', 'app'], label: 'back to user', tone: 'ok', delay: 1.6 },
        ],
        notes: [{ at: 'cpu', text: 'user → kernel → user', tone: 'ctrl', pos: 'top' }],
      },
    },
    {
      label: 'Monolithic',
      tag: 'concept',
      title: 'Monolithic kernel: everything inside',
      body:
        'Kernels can be built in different ways. A **monolithic kernel** puts everything inside kernel mode: memory, files, networking and all the drivers. Linux works this way. It is fast, because the parts talk to each other directly. But a bug in one driver can crash everything.',
      analogy: 'Imagine a bank where every department works together inside the vault. Passing papers is quick, but one clumsy worker in there can cause a disaster for all.',
      deeper:
        'In a **monolithic** design (Linux, FreeBSD) the scheduler, memory manager, VFS, file systems, network stack and drivers all live in one privileged address space and call each other as ordinary functions. That gives excellent performance.\n\nLinux stays flexible with **loadable kernel modules** (`lsmod`, `modprobe`), but a module still runs in ring 0, so a faulty driver can cause a kernel panic. Most Linux crashes are driver bugs.',
      callout: { kind: 'tip', text: 'Type `lsmod` on Linux to see which driver modules are loaded inside your kernel right now.' },
      scene: {
        zones: [{ label: 'Kernel mode (everything)', x: 90, y: 172, w: 400, h: 112, tone: 'ctrl' }],
        active: ['kernel', 'drv'],
        hot: ['kernel-drv'],
      },
    },
    {
      label: 'Microkernel',
      tag: 'concept',
      title: 'Microkernel: keep the core tiny',
      body:
        'A **microkernel** keeps only the most basic jobs in kernel mode. Drivers and file systems move out and run like normal apps in user mode. If a driver crashes, it can just be restarted. That is very safe. But parts must send messages to each other, which is slower.',
      analogy: 'It’s like a bank where only the vault keeper works inside the vault. Every other department works in the lobby and sends notes through the window. Safer, but more back and forth.',
      deeper:
        'A **microkernel** (Mach, MINIX 3, QNX, seL4) keeps only scheduling, basic memory management and IPC in privileged mode. Drivers, file systems and network stacks run as user-space servers that communicate via message passing.\n\nBenefits: fault isolation, a small trusted code base (seL4 is formally verified), easier restarts. Cost: extra IPC and mode switches on every request. QNX runs in many cars and medical devices for this reason.',
      scene: {
        zones: [
          { label: 'User mode', x: 90, y: 20, w: 620, h: 120, tone: 'req' },
          { label: 'User-mode driver', x: 80, y: 172, w: 160, h: 118, tone: 'req' },
          { label: 'Kernel', x: 330, y: 172, w: 140, h: 112, tone: 'ctrl' },
        ],
        active: ['drv', 'kernel'],
        packets: [{ path: ['app', 'kernel', 'drv'], label: 'message', tone: 'ctrl' }],
      },
    },
    {
      label: 'Hybrid',
      tag: 'tradeoff',
      title: 'Hybrid: a bit of both',
      body:
        'Many popular systems mix the two ideas. They are called **hybrid kernels**. Windows and macOS are hybrids. They started from microkernel ideas but put many parts back into kernel mode for speed. Every design trades speed against safety.',
      analogy: 'It’s like a bank that keeps its busiest departments inside the vault for speed, but lets the rest work out in the lobby.',
      deeper:
        '- **Monolithic**: Linux, FreeBSD. Fast; large trusted code base.\n- **Microkernel**: seL4, QNX, MINIX 3. Isolated and robust; IPC overhead.\n- **Hybrid**: Windows NT, macOS/iOS XNU (Mach + BSD in one address space). Microkernel-style structure, monolithic-style performance.\n\nThe lines are blurry: Linux runs some drivers in user space (FUSE file systems, USB via libusb), and Windows moved many drivers to user mode via UMDF.',
      scene: {
        hide: ['browser', 'buggy'],
        active: ['kernel', 'drv'],
        tables: [
          {
            title: 'Kernel designs',
            cols: ['Design', 'Examples', 'Strength'],
            rows: [
              ['Monolithic', 'Linux, BSD', 'Speed'],
              ['Microkernel', 'seL4, QNX', 'Safety'],
              ['Hybrid', 'Windows, macOS', 'Balance'],
            ],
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
        '- Apps run in **user mode** with limited power.\n- The kernel runs in **kernel mode** with full power.\n- The CPU blocks apps that break the rules.\n- Apps ask the kernel through **system calls**.\n- Kernels can be **monolithic** (Linux), **micro** (QNX) or **hybrid** (Windows, macOS).',
      deeper:
        '- Hardware-enforced privilege levels: ring 3 / EL0 for user, ring 0 / EL1 for kernel.\n- Memory protection via page-table permission bits and the MMU; violations trap to the kernel.\n- Controlled entry points: system calls, interrupts, exceptions.\n- Kernel architecture trades performance (fewer boundaries) against isolation (more boundaries).\n\nTry it: `cat /proc/interrupts` shows how often the CPU enters the kernel for each device.',
      scene: { active: ['app', 'browser', 'buggy', 'kernel', 'drv', 'cpu', 'ram', 'disk'] },
    },
  ],
  devNotes: [
    'A segmentation fault or access violation is the CPU’s memory protection catching your bug; read the core dump or run under `gdb`/a debugger rather than guessing.',
    'Code that needs hardware access (custom drivers) is far harder to debug and can crash the machine; prefer user-space options such as libusb, FUSE or UIO when you can.',
    'Running as root/Administrator is still user mode; it only changes what the kernel allows you, not the CPU privilege level.',
    'Time spent in kernel mode shows up as `sy` in `top` and “Kernel time” in Task Manager; a high value points to heavy I/O or too many system calls.',
  ],
  interview: [
    {
      q: 'Why do operating systems need separate user and kernel modes?',
      a: 'To protect the system from faulty or malicious programs. In user mode, the CPU refuses privileged instructions and the MMU blocks access to memory the process doesn’t own, so a bug only kills that process. The kernel runs in privileged mode to manage hardware and enforce policy. User code can only enter kernel mode through controlled gates (system calls, interrupts, exceptions), where the kernel validates every request.',
    },
    {
      q: 'Compare monolithic kernels and microkernels.',
      a: 'A **monolithic** kernel runs all OS services (file systems, drivers, networking) in kernel space and calls them as functions: fast, but a driver bug can crash the system. A **microkernel** keeps only IPC, scheduling and basic memory management privileged and runs other services as user-space servers communicating by messages: better isolation and a smaller trusted base, but more context-switch/IPC overhead. Hybrids like Windows NT and XNU sit in between.',
    },
    {
      q: 'Is root on Linux the same as kernel mode?',
      a: 'No. Root is a user-level permission concept: the kernel grants UID 0 broad privileges (any file, any port, loading modules). But a root process still executes in ring 3 and must use system calls; it can’t execute privileged CPU instructions directly. Root can, however, load a kernel module, which then runs in kernel mode, which is why root access is equivalent to full control.',
    },
  ],
  pitfalls: [
    'Confusing Administrator/root with kernel mode. Admin processes still run in user mode.',
    'Assuming a microkernel is always slower in practice; modern ones like seL4 have very fast IPC, and the overhead depends on the workload.',
    'Thinking a mode switch and a context switch are the same thing. A system call switches mode but usually stays in the same process.',
  ],
};

/* ───────────────────────── Lesson: System calls ───────────────────────── */
const systemCalls: Lesson = {
  id: 'os-system-calls',
  title: 'System Calls',
  minutes: 11,
  level: 'Intermediate',
  summary: 'A system call is how a program asks the kernel to do something it isn’t allowed to do itself, like reading a file.',
  bigIdea: 'A system call is like ordering at a drive-through window: you can’t go into the kitchen, so you speak your order into the window, wait, and your food is passed back out.',
  learn: [
    'What a system call is, with examples like `open`, `read`, `write` and `fork`',
    'How a program traps into the kernel and comes back',
    'What the C library (libc) does for you',
    'Why system calls cost time, and how programs avoid too many',
    'How to watch system calls live with `strace`',
  ],
  metrics: ['Function call', 'System call', 'Disk read'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'app', label: 'Your program', kind: 'app' },
      { id: 'libc', label: 'C library (libc)', kind: 'file' },
      { id: 'kern', label: 'Kernel', kind: 'kernel' },
      { id: 'disk', label: 'Disk', kind: 'disk' },
    ],
    messages: [
      { from: 'app', to: 'libc', label: 'read(fd, buf, 4096)', tone: 'req', detail: 'Looks like a normal function call' },
      { from: 'libc', to: 'kern', label: 'syscall #0 (trap)', tone: 'ctrl', detail: 'Number in rax, args in registers' },
      { from: 'libc', to: 'kern', label: 'CPU now in kernel mode', tone: 'ctrl', note: true },
      { from: 'kern', to: 'disk', label: 'Fetch file blocks', tone: 'req', detail: 'Skipped if already in the page cache' },
      { from: 'disk', to: 'kern', label: '4 KB of data', tone: 'data' },
      { from: 'kern', to: 'libc', label: 'return 4096 (sysret)', tone: 'res', detail: 'Back to user mode' },
      { from: 'libc', to: 'app', label: 'n = 4096', tone: 'res' },
      { from: 'app', to: 'libc', label: 'open("nope.txt")', tone: 'req' },
      { from: 'libc', to: 'kern', label: 'syscall openat', tone: 'ctrl' },
      { from: 'kern', to: 'libc', label: 'return -ENOENT', tone: 'bad', detail: 'No such file or directory' },
      { from: 'libc', to: 'app', label: '-1, errno = ENOENT', tone: 'bad' },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Your program is stuck in the lobby',
      body:
        'Your program runs in **user mode** (the safe mode with limited power). It can do maths all day. But reading a file, printing text, using the network or even ending itself needs the **kernel** (the boss part of the OS). So there must be a safe way to ask. That way is the **system call**.',
      analogy: 'It’s like being in a car at a drive-through. You can’t drive into the kitchen. You need the speaker and the window to get anything.',
      deeper:
        'User-mode code cannot execute privileged instructions or touch device registers. Every interaction with the outside world (files, sockets, processes, time, memory mappings, even `exit`) therefore requires crossing into the kernel.\n\nA **system call** is the defined, numbered interface for that crossing. Linux x86-64 has about 370 of them; Windows exposes the NT native API (`Nt*` functions in `ntdll.dll`) underneath Win32.',
      scene: { upTo: 0 },
    },
    {
      label: 'What',
      tag: 'concept',
      title: 'A system call is a request to the kernel',
      body:
        'A system call is a short, numbered request. Here are some famous ones: `open` (open a file), `read` (get data from it), `write` (send data out), and `fork` (make a copy of this program). Your program says which one it wants and gives the details, like which file and how much.',
      analogy: 'It’s like the drive-through menu. Each item has a number: “Number 3, please, with no onions.” The number is the system call, and “no onions” is the details.',
      deeper:
        'Common Linux syscalls: `openat`, `read`, `write`, `close`, `mmap`, `brk`, `fork`/`clone`, `execve`, `wait4`, `exit_group`, `socket`, `connect`, `accept`, `ioctl`, `futex`, `clock_gettime`, `epoll_wait`.\n\nEach has a number (on x86-64 `read` is 0, `write` 1, `openat` 257). Arguments go in registers (`rdi`, `rsi`, `rdx`, `r10`, `r8`, `r9`), and the return value comes back in `rax`. Negative values signal errors.',
      callout: { kind: 'key', text: 'Anything your program does with the outside world goes through a system call.' },
      scene: { upTo: 1 },
      metrics: { 'Function call': '~1 ns' },
    },
    {
      label: 'Wrapper',
      tag: 'technique',
      title: 'The C library does the paperwork',
      body:
        'You rarely make system calls by hand. Your program calls a normal-looking function like `read()`. That function lives in the **C library** (libc), a toolbox that comes with the OS. It puts the request number and details in the right places, then does the special “knock” that wakes the kernel. That knock is called a **trap**.',
      analogy: 'It’s like a friend in the passenger seat who knows the menu codes. You say “I want fries”, and they speak the exact order into the speaker for you.',
      deeper:
        'On Linux the wrapper is in **glibc** or **musl**; it moves arguments into registers, puts the syscall number in `rax` and executes the `syscall` instruction (a controlled trap). Higher-level runtimes sit on top: Python’s `open()`, Java’s `FileInputStream`, Go’s `os` package (which issues syscalls directly without libc).\n\nOn Windows, `ReadFile()` in `kernel32.dll` calls `NtReadFile` in `ntdll.dll`, which executes `syscall`. Syscall numbers on Windows change between builds, so only `ntdll` uses them directly.',
      scene: { upTo: 2 },
    },
    {
      label: 'Trap',
      tag: 'concept',
      title: 'Into kernel mode',
      body:
        'The trap makes the CPU jump into **kernel mode** and run the kernel’s code at a fixed, safe entry door. Your program can’t pick where to jump in, so it can’t sneak past the checks. The kernel first checks the request: Is this file yours? Is this memory really yours?',
      analogy: 'The speaker only connects to the order desk. You can’t talk straight to the cooks. The order taker checks your order makes sense before passing it on.',
      deeper:
        'The `syscall` instruction raises the privilege level and jumps to the address stored in the `LSTAR` model-specific register, the kernel’s single entry point (`entry_SYSCALL_64` on Linux). The kernel saves user registers, switches to the per-thread kernel stack, and indexes the **syscall table** with `rax`.\n\nIt then validates arguments: file descriptors must exist in the process’s table, user pointers must lie in user space (`copy_from_user`/`copy_to_user`), and permission checks apply.',
      scene: { upTo: 3 },
    },
    {
      label: 'Work',
      tag: 'technique',
      title: 'The kernel does the job',
      body:
        'Now the kernel does the real work. For a `read`, it may need to fetch data from the disk. Disks are slow, so the kernel lets other programs use the CPU while it waits. Often the data is already saved in memory from earlier, and it’s ready almost at once.',
      analogy: 'The kitchen cooks your order. If the fries are already made and sitting under the heat lamp, you get them right away.',
      deeper:
        'For `read`, the VFS finds the file’s inode and checks the **page cache**. On a hit the data is copied straight to your buffer (microseconds). On a miss the file system issues a block request and the calling thread **sleeps**; the scheduler runs something else, and a disk interrupt later wakes it.\n\nThat is why a syscall can be **blocking**. Non-blocking flags (`O_NONBLOCK`), `epoll`, `io_uring` and Windows IOCP let programs avoid stalling.',
      scene: { upTo: 5 },
      metrics: { 'Disk read': '~50–100 µs (NVMe miss)' },
    },
    {
      label: 'Return',
      tag: 'technique',
      title: 'Back to your program',
      body:
        'When the work is done, the kernel puts the answer in a register (a tiny storage slot inside the CPU). Here it is 4096, the number of bytes it read. Then the CPU switches back to **user mode**, and your program carries on from the next line, as if it had called a normal function.',
      analogy: 'The window slides open, your bag of food is handed out, and you drive off to the next thing on your list.',
      deeper:
        'The kernel writes the result to `rax`, restores user registers and executes `sysret` (or `iret`), dropping back to ring 3 at the instruction after `syscall`. libc returns the value to the caller.\n\nBefore returning, the kernel may run pending work such as delivering signals or rescheduling if a higher-priority task became runnable. A short read (fewer bytes than asked for) is normal, so always check the returned count.',
      scene: { upTo: 7 },
    },
    {
      label: 'Errors',
      tag: 'example',
      title: 'When the answer is “no”',
      body:
        'Sometimes the kernel can’t do what you asked. Maybe the file doesn’t exist, or you aren’t allowed to open it. Then it sends back an **error code** instead. The C library turns it into `-1` and stores the reason in a variable called `errno`. Good programs always check for this.',
      analogy: 'You order a milkshake, but the machine is broken. The voice says “Sorry, none today”, and you get a note saying why, instead of a drink.',
      deeper:
        'The raw syscall returns a negative errno (e.g. `-2` = `-ENOENT`). The libc wrapper converts this to `-1` and sets the thread-local `errno`; `perror()` or `strerror(errno)` prints “No such file or directory”. Other common ones: `EACCES` (permission), `EBADF` (bad fd), `EINTR` (interrupted by a signal, often retry), `EAGAIN` (would block), `EMFILE` (too many open files, see `ulimit -n`).\n\nHigher-level languages turn these into exceptions such as Python’s `FileNotFoundError`.',
      callout: { kind: 'warn', text: 'Never assume a system call worked. Always check the result.' },
      scene: { upTo: 11, hi: [9, 10] },
    },
    {
      label: 'Cost',
      tag: 'tradeoff',
      title: 'Every trip to the window takes time',
      body:
        'A system call is much slower than a normal function call. The CPU must switch modes, save its work and run safety checks. So programs try to make fewer trips. Instead of writing one letter at a time, they collect lots of letters in a **buffer** (a waiting area in memory) and write them all at once.',
      analogy: 'Driving round the drive-through once for each fry would be silly. You order the whole meal at once.',
      deeper:
        'A trivial syscall costs roughly **50–200 ns** on modern x86, versus ~1 ns for a function call, and more with Spectre/Meltdown mitigations (KPTI) and cache/TLB disruption afterwards. 1 million single-byte `write()`s can take a second; one 1 MB write takes about a millisecond.\n\nTechniques: stdio buffering (`fwrite`, `BufferedWriter`), `readv`/`writev`, `sendfile`, `mmap`, batching with `io_uring`, and the **vDSO**, which runs `clock_gettime` and `gettimeofday` entirely in user space.',
      scene: { upTo: 7, hi: [1, 2, 5] },
      metrics: { 'System call': '~100 ns' },
    },
    {
      label: 'strace',
      tag: 'example',
      title: 'Watching system calls live',
      body:
        'On Linux, a tool called `strace` lets you spy on every system call a program makes. Type `strace ls` and you’ll see dozens of lines like `openat(...)`, `read(...)` and `write(...)`. It’s a superpower for finding out why a program is stuck or can’t find a file.',
      analogy: 'It’s like reading the drive-through’s order log: every order, at what time, and whether it was served or refused.',
      deeper:
        'Useful commands:\n\n- `strace -f -e trace=openat,read,write ./app`: follow child processes, filter calls.\n- `strace -c ls`: count calls and time spent per syscall.\n- `strace -p 1234`: attach to a running process (needs ptrace permission).\n- `ltrace` traces library calls; `perf trace` and eBPF tools (`bpftrace`, `opensnoop`) have far lower overhead for production.\n\nmacOS uses `dtruss`/`fs_usage`; Windows uses Process Monitor (Sysinternals).',
      callout: { kind: 'tip', text: 'Try `strace -c ls` to see a count of every system call `ls` makes.' },
      scene: { upTo: 7, hi: [0, 1, 6] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **system call** asks the kernel to do something for your program.\n- Famous ones: `open`, `read`, `write`, `fork`.\n- The C library wraps them; a **trap** jumps into the kernel.\n- Errors come back as `-1` plus `errno`.\n- They cost time, so programs batch their work. Watch them with `strace`.',
      deeper:
        '- User code enters the kernel only through a fixed gate (`syscall`/`svc`), indexed by syscall number.\n- The kernel validates arguments and permissions, may block, then returns via `sysret`.\n- libc/ntdll wrappers translate return codes into `errno` or `GetLastError()`.\n- Syscalls cost ~100 ns plus side effects; buffering, batching and the vDSO reduce them.\n- Observe with `strace`, `perf trace`, eBPF or Process Monitor.',
      scene: { upTo: 11 },
    },
  ],
  devNotes: [
    'Buffer your I/O: unbuffered single-byte reads/writes are a classic 100× slowdown. Use buffered streams and write in chunks.',
    'Always check return values and handle `EINTR` and short reads/writes; robust code loops until all bytes are transferred.',
    'When a program “can’t find” a config file, `strace -f -e trace=openat` shows exactly which paths it tried.',
    'Containers and sandboxes restrict syscalls with **seccomp** filters; an `EPERM` from an unusual syscall inside Docker is often seccomp.',
    'For high-throughput servers, use event APIs (`epoll`, `kqueue`, IOCP) or `io_uring` to reduce syscalls per request.',
  ],
  interview: [
    {
      q: 'What happens, step by step, when a program calls read()?',
      a: 'The libc wrapper places the syscall number (0 on x86-64) and arguments in registers and executes `syscall`. The CPU switches to ring 0 and jumps to the kernel entry point, which saves registers and dispatches via the syscall table to `ksys_read`. The kernel validates the fd and buffer, checks the page cache, may block on disk I/O, copies data to the user buffer, and returns the byte count via `sysret`. libc sets `errno` on failure.',
    },
    {
      q: 'Why are system calls more expensive than function calls?',
      a: 'They involve a privilege transition: saving and restoring registers, switching stacks, possibly switching page tables (KPTI), and running argument validation. They also pollute caches, the TLB and branch predictors, slowing the code that follows. A trivial syscall costs tens to hundreds of nanoseconds versus about a nanosecond for a function call, and blocking calls may also trigger a context switch.',
    },
    {
      q: 'What is the vDSO?',
      a: 'The virtual dynamic shared object is a small library the Linux kernel maps into every process. It implements a few read-only syscalls, notably `clock_gettime` and `gettimeofday`, in user space by reading kernel-maintained data pages. That avoids a mode switch for very frequent calls such as timestamps, which matters for logging and tracing-heavy code.',
    },
  ],
  pitfalls: [
    'Assuming `read(fd, buf, 4096)` always returns 4096 bytes. Short reads are normal on pipes, sockets and at end of file.',
    'Running `strace` on a latency-sensitive production process; it uses ptrace and can slow it dramatically. Prefer `perf trace` or eBPF.',
    'Confusing library calls with system calls: `printf` and `malloc` are library functions that only sometimes make syscalls (`write`, `brk`/`mmap`).',
  ],
};

const chapter: Chapter = {
  id: 'os-intro',
  num: 1,
  title: 'What an OS Does',
  blurb: 'Meet the operating system: the manager that boots your computer, guards the hardware and runs every app through system calls.',
  lessons: [whatIsAnOs, bootProcess, kernelUserMode, systemCalls],
  quiz: [
    {
      q: 'What is the main job of the kernel?',
      options: [
        'To draw the desktop wallpaper and icons',
        'To control the hardware and share it safely between programs',
        'To store your files permanently when the power is off',
        'To connect your computer to the Internet',
      ],
      answer: 1,
      explain: 'The kernel is the privileged core of the OS: it schedules the CPU, manages memory and drives devices on behalf of all programs.',
    },
    {
      q: 'You press the power button. Which runs first?',
      options: ['The bootloader (GRUB)', 'systemd', 'The kernel', 'The firmware (UEFI/BIOS)'],
      answer: 3,
      explain: 'The CPU starts executing firmware stored in flash on the motherboard. It runs POST and then loads the bootloader, which loads the kernel.',
    },
    {
      q: 'On a Linux system, what is PID 1?',
      options: [
        'The init process (usually systemd) that starts all other services',
        'The bootloader',
        'The first app you open after logging in',
        'The kernel’s interrupt handler',
      ],
      answer: 0,
      explain: 'The kernel starts init as process 1. It is the ancestor of every user-space process and starts services up to the login screen.',
    },
    {
      q: 'A buggy app tries to write into memory owned by another app. What normally happens?',
      options: [
        'The other app’s data is silently overwritten',
        'The whole computer restarts',
        'The CPU raises a fault and the kernel stops the buggy app',
        'The write is saved to disk instead',
      ],
      answer: 2,
      explain: 'Memory protection (the MMU) blocks the access and traps into the kernel, which kills the offending process with a segmentation fault or access violation.',
    },
    {
      q: 'Which is an example of a monolithic kernel?',
      options: ['seL4', 'Linux', 'QNX', 'MINIX 3'],
      answer: 1,
      explain: 'Linux runs its file systems, networking and drivers inside kernel space. seL4, QNX and MINIX 3 are microkernels.',
    },
    {
      q: 'A program writes a 1 MB file one byte at a time with `write()`, and it is very slow. What is the best fix?',
      options: [
        'Buffer the data and write it in large chunks',
        'Run the program as Administrator/root',
        'Add more RAM',
        'Call `fork()` before each write',
      ],
      answer: 0,
      explain: 'Each `write()` is a system call with fixed overhead. Batching data in a buffer cuts a million syscalls down to a handful.',
    },
    {
      q: 'Which tool shows every system call a Linux program makes?',
      options: ['`df -h`', '`free -h`', '`uname -a`', '`strace`'],
      answer: 3,
      explain: '`strace` uses ptrace to log each system call with its arguments and result. `df` shows disk space, `free` memory and `uname` the OS version.',
    },
  ],
  terms: {
    RAM: { full: 'Random Access Memory', desc: 'Fast, temporary memory where running programs and their data live. It is cleared when power is lost.' },
    ROM: { full: 'Read-Only Memory', desc: 'Memory whose contents survive power-off; used to hold firmware.' },
    BIOS: { full: 'Basic Input/Output System', desc: 'The legacy PC firmware that tests hardware and starts the bootloader. Replaced by UEFI.' },
    UEFI: { full: 'Unified Extensible Firmware Interface', desc: 'Modern PC firmware that replaces BIOS; supports GPT disks, Secure Boot and loads EFI programs.' },
    POST: { full: 'Power-On Self-Test', desc: 'The firmware’s quick hardware check right after the computer is switched on.' },
    GRUB: { full: 'GRand Unified Bootloader', desc: 'The common Linux bootloader that shows the boot menu and loads the kernel.' },
    PID: { full: 'Process ID', desc: 'The number the OS gives each running process.' },
    MMU: { full: 'Memory Management Unit', desc: 'CPU hardware that translates virtual addresses to physical ones and enforces memory protection.' },
    GPU: { full: 'Graphics Processing Unit', desc: 'A processor specialised for drawing graphics and doing many calculations in parallel.' },
    SSD: { full: 'Solid-State Drive', desc: 'Fast storage built from flash memory chips, with no moving parts.' },
    HDD: { full: 'Hard Disk Drive', desc: 'Storage that keeps data on spinning magnetic platters; cheaper but slower than an SSD.' },
    POSIX: { full: 'Portable Operating System Interface', desc: 'A standard set of system APIs and tools shared by Unix-like systems such as Linux and macOS.' },
    TPM: { full: 'Trusted Platform Module', desc: 'A security chip that stores keys and records boot measurements.' },
    ESP: { full: 'EFI System Partition', desc: 'A small FAT32 disk partition where UEFI finds bootloaders.' },
    MBR: { full: 'Master Boot Record', desc: 'The first 512 bytes of a disk used by legacy BIOS booting and old-style partitioning.' },
    GPT: { full: 'GUID Partition Table', desc: 'The modern disk partitioning scheme used with UEFI.' },
    NVRAM: { full: 'Non-Volatile RAM', desc: 'Small memory that keeps settings, such as the boot order, without power.' },
    SMP: { full: 'Symmetric Multiprocessing', desc: 'A system where several identical CPU cores share memory and are all run by one OS.' },
    KPTI: { full: 'Kernel Page-Table Isolation', desc: 'A Linux defence against Meltdown that keeps kernel memory unmapped while user code runs.' },
    vDSO: { full: 'virtual Dynamic Shared Object', desc: 'A tiny kernel-provided library mapped into each process so some calls (like reading the clock) skip the kernel.' },
    VFS: { full: 'Virtual File System', desc: 'The kernel layer that gives all file systems one common interface.' },
    IPC: { full: 'Inter-Process Communication', desc: 'Ways for separate processes to exchange data or signals.' },
    EEVDF: { full: 'Earliest Eligible Virtual Deadline First', desc: 'The Linux CPU scheduler since kernel 6.6, successor to CFS.' },
    CFS: { full: 'Completely Fair Scheduler', desc: 'The Linux CPU scheduler from 2007 until it was replaced by EEVDF.' },
  },
};

export default chapter;
