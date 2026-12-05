import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Virtual machines (topology + zones) ───────────────────────── */
const virtualMachines: Lesson = {
  id: 'os-virtual-machines',
  title: 'Virtual Machines & Hypervisors',
  minutes: 12,
  level: 'Intermediate',
  summary: 'A hypervisor splits one physical computer into several pretend computers, each running its own complete operating system.',
  bigIdea: 'A server running VMs is like a big house split into flats: the landlord (hypervisor) shares out the rooms, water and power, and each family (guest OS) lives as if the flat were its own house.',
  learn: [
    'What a virtual machine is, and why it thinks it owns the computer',
    'What a hypervisor does',
    'The difference between type 1 and type 2 hypervisors',
    'How CPU features like VT-x and AMD-V make VMs fast',
    'Why almost the whole cloud runs on VMs',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'vm1', kind: 'vm', x: 160, y: 60, label: 'VM 1', sub: 'Ubuntu', info: 'A complete guest OS with its own kernel, 4 virtual CPUs and 8 GB RAM.' },
      { id: 'vm2', kind: 'vm', x: 330, y: 60, label: 'VM 2', sub: 'Windows Server', info: 'A different OS on the same hardware.' },
      { id: 'vm3', kind: 'vm', x: 500, y: 60, label: 'VM 3', sub: 'Debian', info: 'Could belong to a completely different customer.' },
      { id: 'cloud', kind: 'cloud', x: 680, y: 170, label: 'Cloud API', sub: 'AWS / Azure / GCP', info: 'Where you click “create VM”; it tells a hypervisor somewhere to start one.' },
      { id: 'hv', kind: 'kernel', x: 330, y: 170, label: 'Hypervisor', sub: 'type 1: KVM / ESXi / Hyper-V', info: 'Runs right on the hardware and shares it between VMs.' },
      { id: 't2', kind: 'app', x: 330, y: 170, label: 'VirtualBox', sub: 'type 2: an app', info: 'A hypervisor that runs as a normal app on your desktop OS.' },
      { id: 'hostos', kind: 'laptop', x: 330, y: 280, label: 'Host OS', sub: 'Windows / macOS / Linux', info: 'Your everyday OS. A type 2 hypervisor runs on top of it.' },
      { id: 'cpu', kind: 'cpu', x: 180, y: 380, label: 'CPU', info: 'Has virtualization extensions: Intel VT-x or AMD-V.' },
      { id: 'ram', kind: 'ram', x: 330, y: 380, label: 'RAM', info: 'Split between VMs, with extra page tables (EPT / NPT).' },
      { id: 'disk', kind: 'disk', x: 480, y: 380, label: 'Disk + NIC', info: 'Each VM sees a virtual disk file and a virtual network card.' },
    ],
    links: [
      { from: 'vm1', to: 'hv' },
      { from: 'vm2', to: 'hv' },
      { from: 'vm3', to: 'hv' },
      { from: 'hv', to: 'cpu' },
      { from: 'hv', to: 'ram' },
      { from: 'hv', to: 'disk' },
      { from: 'cloud', to: 'hv', label: 'create VM' },
      { from: 'vm1', to: 't2' },
      { from: 'vm2', to: 't2' },
      { from: 'vm3', to: 't2' },
      { from: 't2', to: 'hostos' },
      { from: 'hostos', to: 'cpu' },
      { from: 'hostos', to: 'ram' },
      { from: 'hostos', to: 'disk' },
    ],
  },
  steps: [
    {
      label: 'Waste',
      tag: 'problem',
      title: 'One big computer, mostly asleep',
      body:
        'Companies used to run one program per **server** (a powerful computer in a data centre). Most of the time, that server was barely working, maybe 10% busy. That is a lot of money, power and space wasted. Could one machine safely do the work of ten, while keeping each job apart?',
      analogy: 'Imagine a huge house where one person lives in just one room. The other rooms sit empty, but you still pay to heat them all.',
      deeper:
        'Before virtualization, data centres followed “one app, one server” for isolation and compatibility: different apps needed different OS versions and could not be trusted not to crash each other. Typical utilisation was 5–15 %.\n\nRunning many apps on one OS risks dependency conflicts, noisy neighbours and one crash or breach taking out everything. The goal: **consolidate** workloads while keeping strong isolation.',
      scene: {
        hide: ['vm1', 'vm2', 'vm3', 'cloud', 'hv', 't2', 'hostos'],
        active: ['cpu', 'ram', 'disk'],
        notes: [{ at: 'ram', text: 'Only 10% busy 😴', tone: 'bad', pos: 'top' }],
        zones: [{ label: 'Hardware', x: 110, y: 330, w: 440, h: 105, tone: 'data' }],
      },
    },
    {
      label: 'VM',
      tag: 'concept',
      title: 'A virtual machine: a pretend computer',
      body:
        'A **virtual machine** (VM) is a pretend computer made of software. It has its own pretend CPU, memory and disk. You can install a whole **operating system** (like Windows or Linux) inside it. That OS, called the **guest**, has no idea it isn’t running on a real machine. Several VMs can share one real computer.',
      analogy: 'It’s like splitting the big house into flats. Each family has its own front door, kitchen and rules, and feels like it has a whole house.',
      deeper:
        'A **VM** emulates a complete machine: virtual CPUs (vCPUs), guest-physical memory, virtual disks (files such as `.qcow2`, `.vmdk`, `.vhdx`) and virtual NICs. Each runs an unmodified **guest OS** with its own kernel.\n\nVMs are strongly isolated: a crash or compromise inside one guest does not affect others. They can be **snapshotted**, cloned, paused and even **live-migrated** between physical hosts with milliseconds of downtime.',
      callout: { kind: 'key', text: 'Each VM runs its own full operating system, kernel and all.' },
      scene: {
        hide: ['cloud', 't2', 'hostos'],
        active: ['vm1', 'vm2', 'vm3'],
        notes: [{ at: 'vm3', text: 'Each one thinks it owns\nthe whole computer', pos: 'right' }],
        zones: [
          { label: 'Guests', x: 100, y: 15, w: 460, h: 115, tone: 'req' },
          { label: 'Hardware', x: 110, y: 330, w: 440, h: 105, tone: 'data' },
        ],
      },
    },
    {
      label: 'Hypervisor',
      tag: 'concept',
      title: 'The hypervisor shares everything out',
      body:
        'A program called the **hypervisor** sits between the VMs and the real hardware. It decides which VM gets the real CPU, and when. It gives each VM its own slice of memory. It keeps them from peeking at each other. When a guest tries something risky, the hypervisor steps in.',
      analogy: 'The hypervisor is the landlord. He shares out the water, power and heating, and makes sure no family can walk into another family’s flat.',
      deeper:
        'The **hypervisor** (or VMM, virtual machine monitor) schedules vCPUs onto physical cores, allocates and isolates guest memory, and provides virtual devices.\n\nIt uses **trap-and-emulate**: guests run directly on the CPU, but privileged operations (touching page tables, I/O ports, control registers) trap to the hypervisor, which emulates their effect safely. Paravirtual drivers like **virtio** let guests talk to virtual devices efficiently instead of emulating real hardware register by register.',
      scene: {
        hide: ['cloud', 't2', 'hostos'],
        active: ['hv'],
        packets: [
          { path: ['vm1', 'hv', 'cpu'], label: 'run my code', tone: 'req' },
          { path: ['vm2', 'hv', 'ram'], label: 'need memory', tone: 'data', delay: 0.6 },
          { path: ['vm3', 'hv', 'disk'], label: 'write disk', tone: 'ctrl', delay: 1.2 },
        ],
        zones: [
          { label: 'Guests', x: 100, y: 15, w: 460, h: 115, tone: 'req' },
          { label: 'Hardware', x: 110, y: 330, w: 440, h: 105, tone: 'data' },
        ],
      },
    },
    {
      label: 'Type 1',
      tag: 'concept',
      title: 'Type 1: right on the hardware',
      body:
        'A **type 1** hypervisor runs directly on the computer, with no normal OS underneath. It is small, fast and very secure. Data centres and the cloud use this kind. Examples are **VMware ESXi**, **Microsoft Hyper-V** and **KVM**, which is built into Linux.',
      analogy: 'It’s like a landlord who lives in the basement and controls the building’s main pipes and fuse box directly.',
      deeper:
        '**Type 1 (bare-metal)** hypervisors run directly on hardware: VMware ESXi, Xen, Microsoft Hyper-V (Windows itself becomes a privileged “root partition” VM when Hyper-V is on), and **KVM**, a Linux kernel module that turns Linux into a hypervisor (`/dev/kvm`), paired with QEMU or Firecracker for device emulation.\n\nAWS **Nitro** uses a minimal KVM-based hypervisor with I/O offloaded to dedicated cards. A small hypervisor means a small trusted computing base.',
      scene: {
        hide: ['cloud', 't2', 'hostos'],
        active: ['hv', 'cpu', 'ram', 'disk'],
        hot: ['hv-cpu', 'hv-ram', 'hv-disk'],
        notes: [{ at: 'hv', text: 'Runs directly on\nthe hardware', tone: 'ok', pos: 'right' }],
        zones: [{ label: 'Hardware', x: 110, y: 330, w: 440, h: 105, tone: 'data' }],
      },
    },
    {
      label: 'Type 2',
      tag: 'concept',
      title: 'Type 2: an app on your desktop',
      body:
        'A **type 2** hypervisor is a normal app that runs on top of your everyday OS. You install it like any program. It’s great for trying out Linux on a Windows laptop, or testing an old app. Examples are **VirtualBox**, **VMware Workstation** and **Parallels** on Mac. It’s a little slower, because the host OS sits in the middle.',
      analogy: 'It’s like a family sub-letting rooms in their own flat. It works, but every request goes through the main tenant first.',
      deeper:
        '**Type 2 (hosted)** hypervisors run as processes on a host OS: Oracle VirtualBox, VMware Workstation/Fusion, Parallels Desktop, QEMU without KVM. The host OS schedules them and owns the real drivers, so I/O passes through extra layers.\n\nThe line is blurry today: they all use the same CPU virtualization extensions, and VirtualBox and VMware can run on top of Hyper-V on Windows (via the Windows Hypervisor Platform). WSL2 and Docker Desktop actually run a lightweight Hyper-V VM.',
      scene: {
        hide: ['cloud', 'hv'],
        active: ['t2', 'hostos'],
        hot: ['t2-hostos'],
        packets: [{ path: ['vm1', 't2', 'hostos', 'cpu'], label: 'run my code', tone: 'req' }],
        zones: [
          { label: 'Your desktop OS', x: 200, y: 140, w: 260, h: 180, tone: 'ctrl' },
          { label: 'Hardware', x: 110, y: 330, w: 440, h: 105, tone: 'data' },
        ],
      },
    },
    {
      label: 'VT-x',
      tag: 'technique',
      title: 'CPUs that help: VT-x and AMD-V',
      body:
        'Early VMs were slow, because the hypervisor had to check almost every risky instruction by hand. Modern CPUs have special helpers built in: **Intel VT-x** and **AMD-V**. The guest’s code runs straight on the real CPU at full speed. Only rare, risky moments hop out to the hypervisor. That makes VMs nearly as fast as real computers.',
      analogy: 'It’s like a building with smart locks built in. Families come and go freely, and the landlord is only called when someone tries a door they shouldn’t.',
      deeper:
        '**Intel VT-x** (VMX) and **AMD-V** (SVM) add a guest mode. The CPU runs guest code natively until a configured event (I/O, certain instructions, interrupts) causes a **VM exit** to the hypervisor, which handles it and does a **VM entry** back. **EPT** (Intel) / **NPT** (AMD) add a second level of hardware page tables (guest-virtual → guest-physical → host-physical), removing costly shadow page tables.\n\nCheck support on Linux with `grep -E \'vmx|svm\' /proc/cpuinfo`; on Windows, Task Manager → Performance → CPU shows “Virtualization: Enabled”.',
      callout: { kind: 'tip', text: 'If VMs won’t start on your PC, virtualization may be switched off in the firmware settings (BIOS/UEFI).' },
      scene: {
        hide: ['cloud', 't2', 'hostos'],
        active: ['cpu', 'vm1'],
        hot: ['hv-cpu'],
        packets: [
          { path: ['vm1', 'hv'], label: 'VM exit (I/O)', tone: 'ctrl' },
          { path: ['hv', 'vm1'], label: 'VM entry', tone: 'ok', delay: 1.4 },
        ],
        notes: [{ at: 'cpu', text: 'VT-x / AMD-V\n+ EPT / NPT', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Cloud',
      tag: 'example',
      title: 'Why the cloud runs on VMs',
      body:
        'When you rent a server in the **cloud** (computers in someone else’s data centre), you usually get a VM. One huge machine can host VMs for many customers safely. You can create one in a minute, make it bigger, take a snapshot, or delete it. You only pay while it runs.',
      analogy: 'It’s like a hotel instead of buying a house. You book a room tonight, upgrade to a suite tomorrow, and check out when you’re done.',
      deeper:
        'Cloud providers (AWS EC2, Azure VMs, Google Compute Engine) sell VMs on multi-tenant hosts. Virtualization gives them **isolation** between customers, **elasticity** (create from an image in seconds to minutes via API), **live migration** for maintenance, and **overcommit** to raise utilisation.\n\nInstance types map to vCPU/RAM slices of a host; “bare-metal” instances skip the hypervisor for special needs. Even serverless platforms like AWS Lambda run each function inside a **Firecracker microVM**.',
      scene: {
        hide: ['t2', 'hostos'],
        active: ['cloud', 'vm3'],
        hot: ['cloud-hv'],
        packets: [
          { path: ['cloud', 'hv'], label: 'create VM', tone: 'req' },
          { path: ['hv', 'vm3'], label: 'boot Debian', tone: 'ok', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Cost',
      tag: 'tradeoff',
      title: 'Strong walls, but heavy',
      body:
        'VMs keep jobs very well apart, because each has its own OS. But that is also the cost. Every VM carries a whole OS, using a gigabyte or more of memory. It takes seconds or minutes to start up, like a real computer. Next lesson, you’ll meet a lighter option: **containers**.',
      analogy: 'Every flat has its own boiler, kitchen and fuse box. That’s safe and private, but it takes up lots of space and costs a lot to build.',
      deeper:
        'Each VM duplicates a kernel, init system and base userland: typically 0.5–2 GB RAM and several GB of disk, and boot times from ~1 s (tuned microVMs) to a minute. With hardware assists, CPU overhead is usually a few percent; I/O overhead depends on virtio, SR-IOV or device passthrough.\n\nAdvantages remain: different OS kernels side by side, a strong hardware-enforced boundary, and mature tooling for snapshots and migration.',
      scene: {
        hide: ['cloud', 't2', 'hostos'],
        active: ['vm1', 'vm2', 'vm3'],
        notes: [
          { at: 'vm1', text: 'Full OS: ~1 GB', tone: 'bad', pos: 'left' },
          { at: 'vm3', text: 'Boots in ~30 s', tone: 'bad', pos: 'right' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **VM** is a pretend computer running its own full OS.\n- The **hypervisor** shares real hardware between VMs and keeps them apart.\n- **Type 1** runs on the hardware; **type 2** is an app on your OS.\n- **VT-x** and **AMD-V** make VMs nearly full speed.\n- The cloud rents out VMs because they are safe, flexible and quick to create.',
      deeper:
        '- VMs virtualise CPU, memory and devices; each runs an unmodified guest kernel.\n- Hypervisors use trap-and-emulate plus paravirtual devices (virtio).\n- Type 1: ESXi, Hyper-V, Xen, KVM. Type 2: VirtualBox, VMware Workstation, Parallels.\n- VT-x/AMD-V (VM exits/entries) and EPT/NPT (2-level paging) give near-native performance.\n- Cloud: multi-tenant isolation, elasticity, snapshots, live migration; microVMs (Firecracker) for serverless.\n\nTry it: `systemd-detect-virt` or `lscpu | grep Hypervisor` tells you if you’re inside a VM.',
      scene: {
        active: ['vm1', 'vm2', 'vm3', 'hv', 'cloud'],
        hide: ['t2', 'hostos'],
      },
    },
  ],
  devNotes: [
    'Use `systemd-detect-virt`, `lscpu` or `dmidecode -s system-product-name` to see whether your code runs in a VM; timing-sensitive benchmarks behave differently there.',
    'Cloud vCPUs are often hyper-threads, and burstable instance types (AWS t-family) throttle after credits run out; watch **steal time** (`st` in `top`) to spot a noisy host.',
    'Prefer paravirtual drivers (virtio-net, virtio-blk/scsi, Hyper-V synthetic devices); emulated e1000/IDE devices are much slower.',
    'Treat VMs as cattle: build them from images (Packer, cloud-init) rather than hand-configuring, so you can recreate them.',
  ],
  interview: [
    {
      q: 'What is the difference between a type 1 and a type 2 hypervisor?',
      a: 'A **type 1** (bare-metal) hypervisor runs directly on hardware and owns scheduling and memory, e.g. ESXi, Xen, Hyper-V and KVM; it is used in data centres for performance and a small attack surface. A **type 2** (hosted) hypervisor runs as an application on a general-purpose OS, e.g. VirtualBox or VMware Workstation, relying on the host for drivers. Both use the same CPU extensions today.',
    },
    {
      q: 'How do hardware virtualization extensions improve VM performance?',
      a: 'VT-x/AMD-V add a guest execution mode, so guest code (including its kernel) runs natively and only configured sensitive events trigger a VM exit to the hypervisor. This replaced binary translation and heavy trapping. EPT/NPT add hardware two-dimensional page tables, so guests manage their own page tables without the hypervisor maintaining shadow copies, cutting memory-virtualization overhead dramatically.',
    },
    {
      q: 'Why do cloud providers use VMs rather than giving each customer a physical server?',
      a: 'VMs let many tenants share one host with strong, hardware-enforced isolation, raising utilisation. They can be created from images via API in seconds, resized, snapshotted and live-migrated for maintenance, and billed per second. Providers still offer bare-metal instances for workloads that need direct hardware access or licensing reasons.',
    },
  ],
  pitfalls: [
    'Assuming a vCPU equals a physical core; it is usually a scheduled hyper-thread that may be shared or throttled.',
    'Thinking VMs are inherently slow: with VT-x/AMD-V, EPT and virtio, CPU-bound work is typically within a few percent of bare metal.',
    'Forgetting VMs share physical hardware, so side channels (e.g. cache timing) and noisy neighbours still exist.',
  ],
};

/* ───────────────────────── Lesson: Containers (topology + zones) ───────────────────────── */
const containers: Lesson = {
  id: 'os-containers',
  title: 'Containers: Namespaces, cgroups & Images',
  minutes: 13,
  level: 'Intermediate',
  summary: 'A container is a normal process that the kernel fences in: namespaces limit what it can see, cgroups limit how much it can use, and an image gives it its own files.',
  bigIdea: 'Containers are like stalls in one big food court: each stall has its own walls, menu and budget, but they all share the same building, kitchen plumbing and electricity (one kernel).',
  learn: [
    'How containers differ from virtual machines',
    'How namespaces control what a process can see',
    'How cgroups control how much a process can use',
    'What images and layers are, and what Docker does',
    'Why containers start in milliseconds, and what that costs in isolation',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'c1', kind: 'container', x: 140, y: 70, label: 'web', sub: 'nginx', info: 'A container: really just a fenced-in Linux process.' },
      { id: 'c2', kind: 'container', x: 300, y: 70, label: 'api', sub: 'node 22', info: 'Has its own files, network and process list.' },
      { id: 'c3', kind: 'container', x: 460, y: 70, label: 'db', sub: 'postgres', info: 'Limited by cgroups to its share of CPU and memory.' },
      { id: 'kernel', kind: 'kernel', x: 300, y: 230, label: 'Linux kernel', sub: 'shared by all', info: 'One kernel serves every container on the host.' },
      { id: 'engine', kind: 'app', x: 620, y: 230, label: 'Docker engine', sub: 'containerd + runc', info: 'Pulls images and asks the kernel to set up namespaces and cgroups.' },
      { id: 'registry', kind: 'cloud', x: 660, y: 370, label: 'Registry', sub: 'Docker Hub / GHCR', info: 'Stores images as stacks of layers.' },
      { id: 'cpu', kind: 'cpu', x: 160, y: 370, label: 'CPU' },
      { id: 'ram', kind: 'ram', x: 320, y: 370, label: 'RAM' },
    ],
    links: [
      { from: 'c1', to: 'kernel', label: 'syscalls' },
      { from: 'c2', to: 'kernel' },
      { from: 'c3', to: 'kernel' },
      { from: 'kernel', to: 'cpu' },
      { from: 'kernel', to: 'ram' },
      { from: 'engine', to: 'kernel', label: 'clone() + cgroups' },
      { from: 'registry', to: 'engine', label: 'pull' },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: '“It works on my machine!”',
      body:
        'Your app needs exact versions of many tools and libraries. On your laptop it works. On the server, something is slightly different, and it breaks. A VM could fix this, but a whole extra OS for every small app is heavy and slow to start. Is there a lighter way to pack an app with everything it needs?',
      analogy: 'Imagine opening a food stall, but every time you move to a new market, the stoves and pans are different and your recipe fails.',
      deeper:
        'Applications depend on a userland: shared libraries (`glibc`, OpenSSL), language runtimes, config files and environment variables. Differences between dev, CI and production cause the classic “works on my machine” failures.\n\nVMs solve packaging and isolation but each carries a full guest kernel and OS: GBs of image, hundreds of MB of RAM, seconds-to-minutes boot. For microservices with dozens of instances, that overhead dominates.',
      scene: {
        hide: ['c1', 'c3', 'engine', 'registry'],
        active: ['c2'],
        notes: [{ at: 'c2', text: 'Needs node 22,\nlibssl 3, …', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Container',
      tag: 'concept',
      title: 'A container is a fenced-in process',
      body:
        'A **container** packs an app with all its files and tools. But here’s the trick: it isn’t a pretend computer. It’s just a normal **process** (a running program), with fences around it. All containers share the same **kernel** (the core of the OS). There’s no extra OS to boot.',
      analogy: 'Food-court stalls each have their own walls and menu, but they share one building, one set of pipes and one electricity supply.',
      deeper:
        'A **container** is one or more Linux processes started with isolated **namespaces**, constrained by **cgroups**, often further restricted with **seccomp**, dropped **capabilities** and an LSM profile (AppArmor/SELinux), and given a root filesystem from an **image**.\n\nRun `ps aux` on the host and you will see container processes listed like any other. There is no guest kernel: `uname -r` inside a container prints the host’s kernel version.',
      callout: { kind: 'key', text: 'VMs share the hardware and each runs its own OS. Containers share one OS kernel.' },
      scene: {
        hide: ['engine', 'registry'],
        active: ['c1', 'c2', 'c3', 'kernel'],
        notes: [{ at: 'kernel', text: 'Same kernel\nfor everyone', pos: 'right' }],
        zones: [
          { label: 'web', x: 85, y: 20, w: 110, h: 105, tone: 'req' },
          { label: 'api', x: 245, y: 20, w: 110, h: 105, tone: 'ok' },
          { label: 'db', x: 405, y: 20, w: 110, h: 105, tone: 'ctrl' },
        ],
      },
    },
    {
      label: 'Namespaces',
      tag: 'technique',
      title: 'Namespaces: what a process can see',
      body:
        '**Namespaces** decide what a process can **see**. Inside its own namespace, the web container sees only its own programs, its own network and its own files. To it, its main program is number 1, as if nothing else existed. It can’t even see the database container running right next door.',
      analogy: 'Each stall has walls and its own little window. The cook sees only their own kitchen and customers, not the stall next door.',
      deeper:
        'Linux has eight namespace types: **pid** (own process tree, first process is PID 1), **net** (own interfaces, routes, ports), **mnt** (own mount table and root filesystem), **uts** (hostname), **ipc**, **user** (map container root to an unprivileged host UID), **cgroup** and **time**.\n\nThey are created with `clone()` / `unshare()` flags and joined with `setns()`. Try `sudo unshare --pid --fork --mount-proc bash` then `ps aux`. List them with `lsns` or `ls -l /proc/self/ns`.',
      scene: {
        hide: ['registry', 'engine'],
        active: ['c1'],
        packets: [{ path: ['c1', 'kernel'], label: 'ps: who’s here?', tone: 'req' }],
        notes: [{ at: 'c1', text: 'I only see PID 1\n(nginx) and my files', tone: 'ok', pos: 'bottom' }],
        zones: [
          { label: 'pid + net + mnt ns', x: 70, y: 20, w: 150, h: 115, tone: 'req' },
        ],
        tables: [
          {
            title: 'Namespace types',
            cols: ['ns', 'isolates'],
            rows: [
              ['pid', 'process IDs'],
              ['net', 'network, ports'],
              ['mnt', 'files / mounts'],
              ['uts', 'hostname'],
              ['user', 'user IDs'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'cgroups',
      tag: 'technique',
      title: 'cgroups: how much a process can use',
      body:
        '**cgroups** (control groups) decide how much a process can **use**. You might give the database half a CPU and 512 MB of memory. If it tries to grab more memory, the kernel stops it. This way, one greedy container can’t starve all the others.',
      analogy: 'Each stall gets a fixed budget of electricity and fridge space. If one stall tries to plug in ten ovens, the fuse for that stall trips, not the whole food court’s.',
      deeper:
        '**cgroups v2** (the default on modern distros) organise processes in a hierarchy under `/sys/fs/cgroup` with controllers for `cpu` (`cpu.max` quota/period, `cpu.weight`), `memory` (`memory.max`, `memory.high`), `io`, and `pids`.\n\nExceeding `memory.max` triggers the cgroup’s **OOM killer** (exit code 137 in Docker/Kubernetes); exceeding CPU quota causes **throttling**, not killing. `docker run --cpus=0.5 --memory=512m` sets these; `docker stats` and `systemd-cgtop` show usage.',
      callout: { kind: 'warn', text: 'If a container is killed with exit code 137, it probably hit its memory limit.' },
      scene: {
        hide: ['registry', 'engine'],
        active: ['c3', 'ram'],
        hot: ['c3-kernel', 'kernel-ram'],
        packets: [{ path: ['c3', 'kernel', 'ram'], label: 'want 2 GB', tone: 'bad', lost: true }],
        tables: [
          {
            title: 'cgroup limits',
            cols: ['container', 'cpu / memory'],
            rows: [
              ['web', '1 core / 256 MB'],
              ['api', '2 cores / 1 GB'],
              ['db', '0.5 core / 512 MB'],
            ],
            hi: [2],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Images',
      tag: 'concept',
      title: 'Images and layers: the stall kit',
      body:
        'A container starts from an **image**: a packed-up set of files with the app and all its tools. Images are built in **layers**, stacked like pancakes. One layer might be a tiny Linux base, the next adds Node, and the top adds your code. Containers that use the same layers share them, saving lots of space.',
      analogy: 'It’s like a flat-pack stall kit: a basic frame, then a counter, then your own signs. Every stall uses the same frame, so the market keeps just one copy of it.',
      deeper:
        'An **OCI image** is a manifest plus a stack of read-only, content-addressed (SHA-256) **layers**, one per filesystem-changing Dockerfile instruction (`FROM`, `RUN`, `COPY`). At run time an **overlay filesystem** (overlayfs) stacks them and adds a thin writable layer per container (copy-on-write).\n\nLayers are cached and shared: 50 containers from `node:22-slim` store the base once. Order Dockerfile steps from least to most frequently changing so rebuilds reuse cache. Inspect with `docker history <image>`.',
      scene: {
        hide: ['cpu', 'ram'],
        active: ['registry', 'engine'],
        hot: ['registry-engine'],
        packets: [{ path: ['registry', 'engine'], label: 'pull layers', tone: 'data' }],
        tables: [
          {
            title: 'Image layers (top first)',
            cols: ['Layer', 'Size'],
            rows: [
              ['COPY ./app', '2 MB'],
              ['RUN npm ci', '40 MB'],
              ['node 22 runtime', '120 MB'],
              ['debian-slim base', '75 MB'],
            ],
            hi: [0],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Docker',
      tag: 'example',
      title: 'Docker puts it all together',
      body:
        '**Docker** is a popular tool that does all of this for you. You type `docker run postgres`. Docker fetches the image, then asks the kernel to make a new process with fresh namespaces and cgroup limits. The database starts inside its fences. One short command, and a complete database is running.',
      analogy: 'Docker is the food-court manager. You say “one pizza stall, please”, and the manager fetches the kit, builds the walls, sets the budget and opens the shutters.',
      deeper:
        '`docker run` → the Docker daemon → **containerd** (pulls and unpacks the image, manages lifecycle) → **runc** (the OCI runtime) which calls `clone()` with namespace flags, writes cgroup limits, sets up the overlay root with `pivot_root`, applies seccomp and capabilities, then `execve()`s the entrypoint as PID 1.\n\nPodman does the same daemonless and rootless; Kubernetes talks to containerd or CRI-O through the CRI. On Windows and macOS, Docker Desktop runs these Linux containers inside a small Linux VM.',
      scene: {
        hide: ['cpu', 'ram'],
        active: ['engine', 'c3'],
        hot: ['engine-kernel', 'c3-kernel'],
        packets: [
          { path: ['engine', 'kernel'], label: 'clone() + limits', tone: 'ctrl' },
          { path: ['kernel', 'c3'], label: 'start postgres', tone: 'ok', delay: 1.3 },
        ],
        notes: [{ at: 'engine', text: '$ docker run postgres', pos: 'top' }],
      },
    },
    {
      label: 'Speed',
      tag: 'concept',
      title: 'Why containers start in milliseconds',
      body:
        'Starting a VM is like turning on a whole computer: it must boot an entire OS. Starting a container is just starting one program, because the kernel is already running. So containers start in well under a second, use far less memory, and you can fit many more on one machine.',
      analogy: 'Building a new house takes months. Opening a new stall in an existing food court takes minutes, because the building, pipes and power are already there.',
      deeper:
        'Container start = create namespaces and cgroups + mount overlay layers + `execve()`: typically **50–300 ms**, dominated by the app itself. A VM must run firmware, a bootloader, a kernel and an init system: seconds to a minute (Firecracker microVMs get ~125 ms by stripping everything).\n\nMemory overhead per container is just the app’s own RSS, and identical layer files share page-cache pages. This density is why orchestrators like Kubernetes can scale replicas up and down in seconds.',
      scene: {
        hide: ['registry'],
        active: ['c1', 'c2', 'c3'],
        tables: [
          {
            title: 'VM vs container',
            cols: ['', 'VM', 'Container'],
            rows: [
              ['Start', '~30 s', '~0.1 s'],
              ['Size', 'GBs', 'MBs'],
              ['Kernel', 'own', 'shared'],
              ['Isolation', 'strong', 'good'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Trade-off',
      tag: 'tradeoff',
      title: 'One shared kernel means thinner walls',
      body:
        'Sharing the kernel is what makes containers light. It is also their weak spot. If an attacker finds a serious bug in the kernel, they might climb over the fence into the whole machine. For untrusted code, companies wrap containers inside tiny VMs. You get fast containers, with VM-strength walls around them.',
      analogy: 'Food-court walls are thin. They keep honest stalls apart, but a determined troublemaker could break through the shared ceiling. For risky tenants, you build a brick room inside.',
      deeper:
        'All containers share one kernel attack surface (~400 syscalls). A kernel privilege-escalation bug, a misconfigured `--privileged` flag, a mounted Docker socket or `CAP_SYS_ADMIN` can lead to **container escape**.\n\nHardening: rootless containers and **user namespaces**, default seccomp profiles, dropped capabilities, read-only root filesystems, AppArmor/SELinux. For multi-tenant or untrusted workloads use sandboxed runtimes: **gVisor** (user-space kernel), **Kata Containers** or **Firecracker** (lightweight VMs per pod).',
      scene: {
        hide: ['registry', 'engine'],
        active: ['kernel'],
        packets: [{ path: ['c1', 'kernel'], label: 'kernel bug exploit', tone: 'bad', lost: true }],
        notes: [{ at: 'kernel', text: 'One kernel =\none shared target', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **container** is a normal process with fences, sharing one kernel.\n- **Namespaces** limit what it can **see**.\n- **cgroups** limit how much it can **use**.\n- **Images** are stacked, shared **layers**; **Docker** builds and runs them.\n- Containers start in milliseconds, but their walls are thinner than a VM’s.',
      deeper:
        '- Container = namespaces (pid, net, mnt, uts, ipc, user, cgroup, time) + cgroups v2 + seccomp/capabilities/LSM + an OCI image root.\n- Images: content-addressed read-only layers on overlayfs with a per-container writable layer.\n- Docker → containerd → runc → `clone()` + `execve()`.\n- Start ~100 ms, overhead ≈ the app itself, versus a full guest OS for VMs.\n- Shared-kernel risk: harden, go rootless, or use gVisor / Kata / Firecracker for untrusted code.\n\nTry it: `docker run --rm -it alpine sh`, then `ps` and `hostname`.',
      scene: {
        active: ['c1', 'c2', 'c3', 'kernel', 'engine'],
        zones: [
          { label: 'web', x: 85, y: 20, w: 110, h: 105, tone: 'req' },
          { label: 'api', x: 245, y: 20, w: 110, h: 105, tone: 'ok' },
          { label: 'db', x: 405, y: 20, w: 110, h: 105, tone: 'ctrl' },
        ],
      },
    },
  ],
  devNotes: [
    'Set memory and CPU limits (`--memory`, `--cpus`, or Kubernetes `resources.limits`); runtimes like the JVM and Node read cgroup limits to size heaps, so test with them on.',
    'Keep images small and cache-friendly: multi-stage builds, slim or distroless bases, copy dependency manifests and install before copying source.',
    'Never run containers `--privileged` or mount `/var/run/docker.sock` unless you accept giving them root on the host.',
    'Remember PID 1 semantics: your entrypoint must forward signals and reap zombies, or use `--init` / tini, so `docker stop` shuts down cleanly.',
    'Containers are ephemeral: write state to volumes or external services, not the container’s writable layer.',
  ],
  interview: [
    {
      q: 'What is the difference between a container and a virtual machine?',
      a: 'A **VM** virtualises hardware and runs a full guest OS with its own kernel on a hypervisor, giving strong isolation at the cost of GBs of overhead and slow boots. A **container** is a set of host processes isolated with namespaces and limited with cgroups, sharing the host kernel. Containers start in milliseconds and pack densely but have a larger shared attack surface, and can only run binaries for the host kernel.',
    },
    {
      q: 'Explain namespaces versus cgroups.',
      a: '**Namespaces** control visibility: a process in its own pid, net, mnt, uts, ipc, user, cgroup or time namespace sees only its own process tree, network stack, mounts, hostname and so on. **cgroups** control resource usage: CPU quota and weight, memory limits (with an OOM kill when exceeded), I/O bandwidth and process counts. Together with seccomp and capabilities they make a container.',
    },
    {
      q: 'Why are container images built in layers?',
      a: 'Each Dockerfile instruction produces a read-only, content-addressed layer. Layers are cached at build time, so unchanged steps are reused, and shared at run time and in registries, so many images based on the same base store and transfer it once. Overlayfs stacks them and adds a copy-on-write writable layer per container.',
    },
    {
      q: 'A container keeps restarting with exit code 137. What is happening?',
      a: '137 = 128 + 9, meaning the process received `SIGKILL`. In containers this is most often the cgroup OOM killer because the container exceeded its memory limit (Kubernetes shows `OOMKilled`). Check `docker inspect` or `kubectl describe pod`, then fix the leak, raise the limit, or tune the runtime heap size to respect the cgroup limit.',
    },
  ],
  pitfalls: [
    'Treating containers as a strong security boundary for untrusted code; a kernel bug or misconfiguration can allow escape.',
    'Running as root inside the container by default; use a non-root `USER` and user namespaces where possible.',
    'Expecting a Linux container to run natively on Windows or macOS; Docker Desktop silently runs a Linux VM for it.',
  ],
};

/* ───────────────────────── Lesson: Security & isolation (topology) ───────────────────────── */
const securityIsolation: Lesson = {
  id: 'os-security-isolation',
  title: 'OS Security & Isolation',
  minutes: 14,
  level: 'Advanced',
  summary: 'Operating systems stack many protective walls, from CPU rings and sandboxes to memory tricks and Secure Boot, so that one bug can’t take over everything.',
  bigIdea: 'OS security is like a castle: a moat, outer walls, inner walls, locked rooms and guards, so if an intruder gets past one, the next one stops them.',
  learn: [
    'How CPU protection rings separate apps from the kernel',
    'How sandboxes contain browser tabs and mobile apps',
    'What ASLR and DEP/NX do to make attacks harder',
    'How Secure Boot checks the OS before it starts',
    'Why least privilege and defense in depth matter',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'tab1', kind: 'process', x: 120, y: 70, label: 'Tab: games site', sub: 'sandboxed renderer', info: 'Runs web page code with almost no rights.' },
      { id: 'tab2', kind: 'process', x: 270, y: 70, label: 'Tab: bank', sub: 'sandboxed renderer', info: 'A separate process, so tabs can’t read each other.' },
      { id: 'browser', kind: 'app', x: 430, y: 70, label: 'Browser main', sub: 'broker process', info: 'Does risky things (files, network) on behalf of tabs, after checking.' },
      { id: 'phone', kind: 'phone', x: 600, y: 70, label: 'Mobile app', sub: 'app sandbox', info: 'Gets only the permissions you grant: camera, contacts, location…' },
      { id: 'filter', kind: 'lock', x: 270, y: 210, label: 'Syscall filter', sub: 'seccomp', info: 'Lets a sandboxed process make only a short list of system calls.' },
      { id: 'kernel', kind: 'kernel', x: 430, y: 210, label: 'Kernel', sub: 'ring 0', info: 'Enforces every check; the most protected code.' },
      { id: 'mem', kind: 'ram', x: 600, y: 210, label: 'Memory', sub: 'ASLR + NX', info: 'Random layout, and data pages that can’t be run as code.' },
      { id: 'fw', kind: 'cert', x: 120, y: 350, label: 'UEFI firmware', sub: 'Secure Boot', info: 'Checks the bootloader’s digital signature before running it.' },
      { id: 'boot', kind: 'file', x: 270, y: 350, label: 'Bootloader', sub: 'signed', info: 'Checks the kernel’s signature before starting it.' },
      { id: 'cpu', kind: 'cpu', x: 600, y: 350, label: 'CPU', sub: 'rings, NX bit', info: 'Hardware that enforces privilege levels and page permissions.' },
    ],
    links: [
      { from: 'tab1', to: 'filter' },
      { from: 'tab2', to: 'filter' },
      { from: 'filter', to: 'kernel' },
      { from: 'tab1', to: 'browser', dashed: true, label: 'IPC' },
      { from: 'browser', to: 'kernel', label: 'syscalls' },
      { from: 'phone', to: 'kernel' },
      { from: 'kernel', to: 'mem' },
      { from: 'mem', to: 'cpu' },
      { from: 'kernel', to: 'cpu' },
      { from: 'fw', to: 'boot' },
      { from: 'boot', to: 'kernel', label: 'verified boot' },
    ],
  },
  steps: [
    {
      label: 'Threat',
      tag: 'problem',
      title: 'Every program has bugs',
      body:
        'Programs are written by people, and people make mistakes. A web page might carry bad code that tries to use a bug in your browser. If every program could do anything it liked, one small bug could let an attacker read your files or take over the whole computer. So how does the OS keep one mistake small?',
      analogy: 'Imagine a castle with just one gate and no inner walls. If an intruder sneaks through the gate, they can walk straight into the treasure room.',
      deeper:
        'Large codebases (browsers, media decoders, drivers) inevitably contain memory-safety bugs such as buffer overflows and use-after-free. Studies from Microsoft and Google attribute roughly **70 %** of serious security bugs in C/C++ code to memory safety.\n\nOS security therefore assumes compromise will happen somewhere and focuses on **containment** and **exploit mitigation**: limiting what compromised code can reach and making bugs much harder to turn into reliable exploits.',
      scene: {
        hide: ['filter', 'fw', 'boot'],
        active: ['tab1'],
        packets: [{ path: ['tab1', 'browser', 'kernel'], label: 'buggy page code', tone: 'bad' }],
        notes: [{ at: 'tab1', text: 'One bug… then\nwhat can it reach?', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Rings',
      tag: 'concept',
      title: 'Recap: protection rings',
      body:
        'Remember the CPU’s **protection rings**? The kernel runs in **ring 0**, with full power. Apps run in **ring 3**, with limited power. An app can’t touch hardware or other apps’ memory directly. It must ask the kernel with a **system call** (a polite request). The CPU itself enforces this rule.',
      analogy: 'The castle has an inner keep where only the royal guards may go. Villagers in the outer courtyard must ask a guard at the gate for anything inside.',
      deeper:
        'x86 has four privilege rings; mainstream OSes use **ring 0** (kernel) and **ring 3** (user). ARM uses exception levels EL0 (apps), EL1 (kernel), EL2 (hypervisor), EL3 (secure monitor). Privileged instructions and kernel-only pages (U/S bit in the page table) fault in user mode.\n\nThe only doors are syscalls, exceptions and interrupts, which enter at kernel-defined entry points. Extra hardware features stop the kernel being tricked too: **SMEP/SMAP** prevent the kernel executing or accessing user memory unintentionally.',
      scene: {
        hide: ['fw', 'boot'],
        active: ['kernel', 'cpu'],
        packets: [{ path: ['browser', 'kernel'], label: 'syscall', tone: 'req' }],
        zones: [
          { label: 'Ring 3 · user mode', x: 55, y: 20, w: 615, h: 125, tone: 'req' },
          { label: 'Ring 0 · kernel mode', x: 205, y: 165, w: 465, h: 110, tone: 'ctrl' },
        ],
      },
    },
    {
      label: 'Sandbox',
      tag: 'technique',
      title: 'Sandboxing browser tabs',
      body:
        'Modern browsers put each website in its own **process** (a separate running program). That process runs in a **sandbox**: a locked room with almost no rights. It can’t open your files or start other programs. If it needs something, it asks the main browser, which checks first. So a bad website stays stuck in its room.',
      analogy: 'Each visitor gets a small locked guest room. If they want something, they ring the steward, who decides whether to fetch it.',
      deeper:
        'Chrome, Edge and Firefox use **site isolation**: renderers per site, running with minimal privilege. On Linux, the sandbox combines namespaces and a **seccomp-bpf** filter that allows only a small set of syscalls; on Windows, restricted tokens, low/untrusted **integrity levels** and AppContainers; on macOS, the Seatbelt sandbox.\n\nPrivileged actions go via **IPC** to a broker (the browser process), which validates every request. An attacker now needs a renderer bug *plus* a sandbox escape, a much costlier chain.',
      callout: { kind: 'key', text: 'A sandbox doesn’t stop bugs from happening. It stops them from spreading.' },
      scene: {
        hide: ['fw', 'boot'],
        active: ['tab1', 'tab2', 'filter'],
        hot: ['tab1-filter'],
        packets: [{ path: ['tab1', 'filter', 'kernel'], label: 'open(/home/…)', tone: 'bad', lost: true }],
        notes: [{ at: 'filter', text: 'Not on the list:\nblocked', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Least privilege',
      tag: 'concept',
      title: 'Least privilege: only the keys you need',
      body:
        '**Least privilege** means giving each program only the powers it truly needs. Phone apps are a good example. Each one lives in its own sandbox. A flashlight app has no reason to read your contacts. If an app wants your camera or location, the phone asks you first, and you can say no.',
      analogy: 'The castle cook gets the kitchen key, not the key to the treasury. If the cook’s keys are stolen, the treasure is still safe.',
      deeper:
        'Android gives each app its own Linux UID, SELinux domain and a seccomp filter; iOS confines apps with a mandatory sandbox profile and entitlements. Runtime **permissions** (camera, location, contacts) are granted per app and can be revoked.\n\nOn servers, apply it the same way: run services as dedicated non-root users, drop Linux **capabilities** (`CAP_NET_BIND_SERVICE` instead of root), use systemd hardening (`ProtectSystem=strict`, `NoNewPrivileges=yes`), and on Windows use standard accounts with UAC rather than daily admin.',
      scene: {
        hide: ['fw', 'boot'],
        active: ['phone'],
        hot: ['phone-kernel'],
        packets: [
          { path: ['phone', 'kernel'], label: 'read contacts?', tone: 'req' },
          { path: ['kernel', 'phone'], label: 'ask the user first', tone: 'ctrl', delay: 1.4 },
        ],
      },
    },
    {
      label: 'ASLR',
      tag: 'technique',
      title: 'ASLR: shuffle the map',
      body:
        'Many attacks need to know exactly **where** things are in memory. **ASLR** (address space layout randomization) moves the program’s pieces to random spots every time it starts. Code, libraries and the stack all land somewhere new. An attacker’s plan that depends on a fixed location simply misses.',
      analogy: 'Imagine the castle rooms swapping places every morning. A thief with yesterday’s map walks into the broom cupboard instead of the treasury.',
      deeper:
        '**ASLR** randomises the base addresses of the executable (when built as PIE), shared libraries, heap, stack and mmap regions; **KASLR** does the same for the kernel. On 64-bit Linux, mmap randomisation has around 28+ bits of entropy.\n\nExploits that need absolute addresses (classic return-to-libc or ROP) must first find an **information leak**. Check: `cat /proc/sys/kernel/randomize_va_space` (2 = full), and run `cat /proc/self/maps` twice to see addresses change. Windows enables ASLR for `/DYNAMICBASE` binaries.',
      scene: {
        hide: ['fw', 'boot', 'cpu'],
        active: ['mem'],
        hot: ['kernel-mem'],
        tables: [
          {
            title: 'libc address each run',
            cols: ['Run', 'libc starts at'],
            rows: [
              ['1', '0x7f3a1c200000'],
              ['2', '0x7f91e4a00000'],
              ['3', '0x7fd05b600000'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'DEP / NX',
      tag: 'technique',
      title: 'DEP / NX: data is not code',
      body:
        'Some attacks sneak bad instructions into memory meant for data, like a text box, then try to run them. **DEP**, also called the **NX bit** (“no execute”), labels each piece of memory: either it can be written, or it can be run, but not both. If the CPU is asked to run data, it refuses and the program stops.',
      analogy: 'In the castle, notes on the notice board are just for reading. Even if someone pins up a note saying “open the treasury”, the guards don’t obey notice-board notes.',
      deeper:
        'Page-table entries carry an **NX/XD** bit (ARM: XN). The OS maps stacks, heaps and data as non-executable and code as read-only + executable: the **W^X** policy. Jumping into injected shellcode triggers a fault, and the process is killed.\n\nAttackers responded with code-reuse techniques (ROP), so modern systems add **control-flow integrity**: Intel CET shadow stacks and indirect branch tracking, ARM PAC and BTI, Windows CFG. JIT engines must carefully flip pages between writable and executable.',
      callout: { kind: 'tip', text: 'ASLR hides where things are. NX stops data from being run. Together they make attacks much harder.' },
      scene: {
        hide: ['fw', 'boot'],
        active: ['mem', 'cpu'],
        hot: ['mem-cpu'],
        packets: [{ path: ['mem', 'cpu'], label: 'run stack bytes?', tone: 'bad', lost: true }],
        notes: [{ at: 'cpu', text: 'NX page:\nrefuse → crash', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Secure Boot',
      tag: 'technique',
      title: 'Secure Boot: check before you start',
      body:
        'What if bad software sneaks in **before** the OS even starts? Then the OS can’t defend itself. **Secure Boot** stops this. When you power on, the firmware (the computer’s built-in startup code) checks a digital signature on the bootloader. The bootloader checks the kernel the same way. Anything unsigned or changed is refused.',
      analogy: 'Before the castle gates open each morning, the captain checks the royal seal on every guard’s orders. A forged seal means that guard doesn’t get in.',
      deeper:
        '**UEFI Secure Boot** verifies each boot stage against keys in firmware (PK, KEK, db/dbx revocation lists): firmware → `shim`/Windows Boot Manager → GRUB → kernel → (optionally) signed kernel modules via Linux **lockdown**.\n\n**Measured boot** extends hashes of each stage into a **TPM**, enabling attestation and sealing secrets (BitLocker, systemd-cryptenroll) to a known-good state. It defends against **bootkits** and rootkits that would load below the OS. Check with `mokutil --sb-state` or `msinfo32` (Secure Boot State).',
      scene: {
        hide: ['tab1', 'tab2', 'phone'],
        active: ['fw', 'boot', 'kernel'],
        hot: ['fw-boot', 'boot-kernel'],
        packets: [
          { path: ['fw', 'boot'], label: 'signature ✓', tone: 'ok' },
          { path: ['boot', 'kernel'], label: 'signature ✓', tone: 'ok', delay: 1.3 },
        ],
        zones: [{ label: 'Boot chain of trust', x: 60, y: 300, w: 270, h: 135, tone: 'ok' }],
      },
    },
    {
      label: 'Layers',
      tag: 'tradeoff',
      title: 'Defense in depth: many walls',
      body:
        'No single wall is perfect. So the OS stacks many of them: sandboxes, least privilege, ASLR, NX, Secure Boot and quick security updates. An attacker has to break through **all** of them, not just one. Each extra wall costs a little speed or convenience, but together they make a successful attack rare and expensive.',
      analogy: 'A good castle has a moat, an outer wall, an inner wall, locked doors and guards. Getting past the moat is just the beginning.',
      deeper:
        '**Defense in depth**: independent layers so that one failure is not fatal. Typical stack: memory-safe languages (Rust in Linux, Windows and Android), compiler hardening (stack canaries, `_FORTIFY_SOURCE`, PIE, RELRO, CFI), ASLR + W^X, sandboxing + least privilege, mandatory access control (SELinux, AppArmor), Secure/Measured Boot, virtualization-based security (Windows VBS/HVCI), and fast patching.\n\nTrade-offs: performance (CFI, mitigations for speculative-execution flaws), compatibility (JITs, old software) and usability (permission prompts).',
      scene: {
        active: ['filter', 'kernel', 'mem', 'cpu', 'fw', 'boot'],
        packets: [
          { path: ['tab1', 'filter'], label: 'blocked', tone: 'bad', lost: true },
          { path: ['mem', 'cpu'], label: 'blocked', tone: 'bad', lost: true, delay: 0.8 },
          { path: ['fw', 'boot'], label: 'blocked', tone: 'bad', lost: true, delay: 1.6 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Rings**: apps run with limited power; the kernel has full power.\n- **Sandboxes** lock browser tabs and phone apps in small rooms.\n- **Least privilege**: only the keys you need.\n- **ASLR** shuffles memory; **NX** stops data being run.\n- **Secure Boot** checks the OS before it starts. Many walls together = **defense in depth**.',
      deeper:
        '- Hardware privilege (rings / exception levels, SMEP/SMAP) is the base boundary.\n- Sandboxes: site isolation + seccomp-bpf / AppContainer / Seatbelt, with brokers over IPC.\n- Least privilege: per-app UIDs, permissions, capabilities, systemd hardening, non-admin accounts.\n- Exploit mitigations: ASLR/KASLR, NX/W^X, CFI (CET, PAC/BTI, CFG), canaries.\n- Secure Boot + measured boot (TPM) protect the chain of trust; layering and patching complete the picture.\n\nTry it: `checksec --file=/bin/ls` lists which mitigations a binary uses.',
      scene: {
        active: ['tab1', 'tab2', 'filter', 'kernel', 'mem', 'cpu', 'fw', 'boot', 'phone', 'browser'],
      },
    },
  ],
  devNotes: [
    'Build with hardening flags: `-fstack-protector-strong -D_FORTIFY_SOURCE=3 -fPIE -pie -Wl,-z,relro,-z,now`, plus `-fcf-protection` on x86; verify with `checksec`.',
    'Run services as unprivileged users with only the capabilities they need; in systemd units add `NoNewPrivileges=yes`, `ProtectSystem=strict`, `PrivateTmp=yes`.',
    'Prefer memory-safe languages (Rust, Go, Java, C#) for code that parses untrusted input, and fuzz any C/C++ parsers you must keep.',
    'Keep Secure Boot enabled and sign custom kernel modules (MOK) rather than disabling it; patch promptly, since mitigations raise cost but do not fix bugs.',
  ],
  interview: [
    {
      q: 'What do ASLR and DEP/NX protect against, and why are both needed?',
      a: '**NX/DEP** marks data pages (stack, heap) non-executable, so injected shellcode cannot run. Attackers then reuse existing code (return-to-libc, ROP), which requires knowing code addresses. **ASLR** randomises those addresses, so a reliable exploit also needs an information leak. Together they turn a single memory bug into a multi-bug chain; CFI and shadow stacks further constrain code reuse.',
    },
    {
      q: 'How does a browser sandbox limit the damage from a malicious web page?',
      a: 'Each site runs in a separate low-privilege renderer process. The OS sandbox (seccomp-bpf and namespaces on Linux, restricted tokens / AppContainer on Windows, Seatbelt on macOS) blocks direct file, process and most network access. The renderer must request privileged actions from a broker process over IPC, which validates them. An attacker needs both a renderer exploit and a sandbox escape.',
    },
    {
      q: 'What is Secure Boot and what attacks does it prevent?',
      a: 'UEFI Secure Boot verifies the digital signature of each boot component (bootloader, kernel, optionally drivers) against keys in firmware before executing it, forming a chain of trust. It prevents bootkits and rootkits that load before the OS and could hide from it. Measured boot complements it by recording hashes in a TPM for attestation and for sealing disk-encryption keys.',
    },
    {
      q: 'Explain least privilege with a concrete server example.',
      a: 'A web server needing port 443 should not run as root. Run it as a dedicated user, grant only `CAP_NET_BIND_SERVICE` (or bind via a socket-activated unit), mount its filesystem read-only except a data directory, set `NoNewPrivileges`, and restrict syscalls with a seccomp profile. A compromise then yields an unprivileged, confined process instead of the whole host.',
    },
  ],
  pitfalls: [
    'Treating one mitigation as sufficient; ASLR without NX, or NX without ASLR, is easily bypassed.',
    'Disabling Secure Boot, ASLR or UAC “to make something work” and never turning them back on.',
    'Running daily work or services as root/Administrator, which turns every bug into full system compromise.',
    'Assuming a sandbox makes code safe to trust; sandbox escapes exist, so patching and layering still matter.',
  ],
};

const chapter: Chapter = {
  id: 'os-virt',
  num: 10,
  title: 'Virtualization & Containers',
  blurb: 'How one computer becomes many with virtual machines and containers, and the walls the OS builds to keep programs safely apart.',
  lessons: [virtualMachines, containers, securityIsolation],
  quiz: [
    {
      q: 'What is the main job of a hypervisor?',
      options: [
        'To compile programs faster',
        'To share one physical machine’s CPU, memory and devices between several isolated virtual machines',
        'To encrypt the hard disk',
        'To replace the CPU’s cache',
      ],
      answer: 1,
      explain: 'A hypervisor schedules vCPUs, allocates guest memory and provides virtual devices, keeping VMs isolated from each other.',
    },
    {
      q: 'You install VirtualBox on your Windows laptop to try Linux. What kind of hypervisor is that?',
      options: [
        'Type 1 (bare-metal)',
        'A container runtime',
        'Type 2 (hosted), running as an app on top of the host OS',
        'A bootloader',
      ],
      answer: 2,
      explain: 'Type 2 hypervisors such as VirtualBox and VMware Workstation run on a normal desktop OS; type 1 hypervisors like ESXi, Hyper-V and KVM run directly on hardware.',
    },
    {
      q: 'What do Intel VT-x and AMD-V provide?',
      options: [
        'Hardware support so guest code runs natively and only sensitive events exit to the hypervisor',
        'Faster network cards',
        'Automatic container image layering',
        'Encryption of RAM',
      ],
      answer: 0,
      explain: 'These CPU extensions add a guest mode with VM exits and entries; EPT/NPT add hardware two-level page tables, making VMs near native speed.',
    },
    {
      q: 'Which statement best describes a Linux container?',
      options: [
        'A small VM with its own kernel',
        'A compressed archive that cannot run',
        'A hardware partition of the CPU',
        'Ordinary host processes isolated with namespaces and limited with cgroups, sharing the host kernel',
      ],
      answer: 3,
      explain: 'Containers share the host kernel; namespaces control what they can see and cgroups control how much they can use.',
    },
    {
      q: 'A container that keeps exceeding its memory limit is killed with exit code 137. Which kernel feature enforced the limit?',
      options: [
        'The pid namespace',
        'ASLR',
        'cgroups (the memory controller)',
        'Secure Boot',
      ],
      answer: 2,
      explain: 'The cgroup memory controller enforces `memory.max`; exceeding it triggers the OOM killer, which sends SIGKILL (128 + 9 = 137).',
    },
    {
      q: 'Why does a container usually start much faster than a VM?',
      options: [
        'Containers use a faster CPU',
        'There is no OS to boot: the kernel is already running, so starting a container is mostly starting a process',
        'Container images are always smaller than 1 MB',
        'Containers skip the scheduler',
      ],
      answer: 1,
      explain: 'A VM must boot firmware, a bootloader, a kernel and init; a container only sets up namespaces, cgroups and a filesystem, then runs the app.',
    },
    {
      q: 'An attacker injects code into a program’s stack buffer and jumps to it, but the program crashes instead of running the code. Which protection most directly stopped it?',
      options: [
        'DEP / the NX bit, which marks the stack as non-executable',
        'Secure Boot',
        'The page cache',
        'Least privilege',
      ],
      answer: 0,
      explain: 'NX/DEP makes data pages such as the stack non-executable, so the CPU faults when asked to run injected bytes there.',
    },
  ],
  terms: {
    VMM: { full: 'Virtual Machine Monitor', desc: 'Another name for a hypervisor: the software that creates and runs virtual machines.' },
    KVM: { full: 'Kernel-based Virtual Machine', desc: 'A Linux kernel module that turns Linux into a type 1 hypervisor.' },
    QEMU: { full: 'Quick Emulator', desc: 'Open-source machine emulator often paired with KVM to provide virtual devices.' },
    ESXi: { full: 'VMware ESXi', desc: 'VMware’s bare-metal (type 1) hypervisor used in data centres.' },
    vCPU: { full: 'Virtual CPU', desc: 'A CPU as seen by a virtual machine, scheduled by the hypervisor onto real cores.' },
    EPT: { full: 'Extended Page Tables', desc: 'Intel hardware support for a second level of address translation for VMs.' },
    NPT: { full: 'Nested Page Tables', desc: 'AMD’s equivalent of EPT for fast VM memory translation.' },
    BIOS: { full: 'Basic Input/Output System', desc: 'The older firmware that starts a PC before the OS loads.' },
    UEFI: { full: 'Unified Extensible Firmware Interface', desc: 'Modern PC firmware that replaced BIOS and supports Secure Boot.' },
    OCI: { full: 'Open Container Initiative', desc: 'The open standard for container image formats and runtimes.' },
    CRI: { full: 'Container Runtime Interface', desc: 'The API Kubernetes uses to talk to container runtimes like containerd and CRI-O.' },
    OOM: { full: 'Out Of Memory', desc: 'When memory runs out; the OOM killer ends a process to free some.' },
    RSS: { full: 'Resident Set Size', desc: 'How much of a process’s memory is actually in RAM right now.' },
    UID: { full: 'User ID', desc: 'A number the OS uses to identify a user account.' },
    PID: { full: 'Process ID', desc: 'A number the OS gives each process to identify it.' },
    RAM: { full: 'Random-Access Memory', desc: 'The computer’s fast, temporary working memory.' },
    ASLR: { full: 'Address Space Layout Randomization', desc: 'Places code, libraries, heap and stack at random addresses each run to make attacks harder.' },
    KASLR: { full: 'Kernel Address Space Layout Randomization', desc: 'ASLR applied to the kernel’s own code and data.' },
    DEP: { full: 'Data Execution Prevention', desc: 'Marks data memory as non-executable so injected code can’t run (Windows name for NX).' },
    NX: { full: 'No-eXecute bit', desc: 'A page-table flag that forbids running code from that memory page.' },
    ROP: { full: 'Return-Oriented Programming', desc: 'An attack technique that chains existing code snippets instead of injecting new code.' },
    CFI: { full: 'Control-Flow Integrity', desc: 'Protections that keep a program’s jumps and returns on their intended paths.' },
    CET: { full: 'Control-flow Enforcement Technology', desc: 'Intel hardware shadow stacks and indirect-branch tracking that implement CFI.' },
    CFG: { full: 'Control Flow Guard', desc: 'Windows’ compiler-and-OS control-flow integrity feature.' },
    PAC: { full: 'Pointer Authentication Codes', desc: 'ARM feature that signs pointers so tampered return addresses are detected.' },
    BTI: { full: 'Branch Target Identification', desc: 'ARM feature that restricts where indirect jumps may land.' },
    SMEP: { full: 'Supervisor Mode Execution Prevention', desc: 'CPU feature stopping the kernel from executing user-space memory.' },
    SMAP: { full: 'Supervisor Mode Access Prevention', desc: 'CPU feature stopping the kernel from accidentally reading or writing user memory.' },
    TPM: { full: 'Trusted Platform Module', desc: 'A security chip that stores keys and boot measurements.' },
    LSM: { full: 'Linux Security Modules', desc: 'The kernel framework that hosts SELinux, AppArmor and other security policies.' },
    UAC: { full: 'User Account Control', desc: 'Windows feature that runs programs without admin rights until you approve elevation.' },
    VBS: { full: 'Virtualization-Based Security', desc: 'Windows uses the hypervisor to isolate critical security parts of the OS.' },
    HVCI: { full: 'Hypervisor-protected Code Integrity', desc: 'Windows feature that uses VBS to allow only signed kernel code to run.' },
    IPC: { full: 'Inter-Process Communication', desc: 'Ways for separate processes to send each other messages or share data.' },
    WSL: { full: 'Windows Subsystem for Linux', desc: 'Runs Linux on Windows; WSL2 uses a lightweight Hyper-V VM.' },
  },
};

export default chapter;
