export const PROC_STATES: [string, string][] = [
  ['New', 'Being created: the OS sets up its PCB and memory'],
  ['Ready', 'Waiting in the queue for a turn on the CPU'],
  ['Running', 'Currently executing on a CPU core'],
  ['Waiting / Blocked', 'Waiting for something (disk, network, keyboard, a lock)'],
  ['Terminated', 'Finished; a zombie until the parent calls wait()'],
];

export const SCHEDULERS: [string, string, string, string][] = [
  ['FCFS', 'No', 'Simple, fair by arrival', 'Convoy effect: short jobs stuck behind long ones'],
  ['SJF', 'No', 'Lowest average waiting time', 'Needs burst estimates; long jobs can starve'],
  ['SRTF', 'Yes', 'Optimal average wait (preemptive SJF)', 'Starvation, lots of switches'],
  ['Round Robin', 'Yes', 'Fair, good response time', 'Quantum too small = overhead; too big = FCFS'],
  ['Priority', 'Either', 'Important work first', 'Starvation (fix with aging)'],
  ['MLFQ', 'Yes', 'Adapts: interactive jobs stay fast', 'Complex to tune'],
  ['CFS / EEVDF (Linux)', 'Yes', 'Fair share of CPU by weight (nice)', 'Not hard real-time'],
];

export const SIGNALS: [string, string, string][] = [
  ['SIGINT (2)', 'Ctrl+C', 'Polite interrupt, can be handled'],
  ['SIGTERM (15)', 'kill PID', 'Please exit, lets the program clean up'],
  ['SIGKILL (9)', 'kill -9 PID', 'Immediate kill, cannot be caught (last resort)'],
  ['SIGSTOP / SIGCONT', 'Ctrl+Z / fg', 'Pause and resume a process'],
  ['SIGSEGV (11)', '(crash)', 'Invalid memory access: segmentation fault'],
  ['SIGCHLD', '(automatic)', 'Tells a parent its child changed state'],
  ['SIGHUP (1)', 'terminal closed', 'Often used to reload config in daemons'],
];

export const OS_COMMANDS: [string, string, string][] = [
  ['List processes', 'tasklist  /  Task Manager', 'ps aux  /  top  /  htop'],
  ['Kill a process', 'taskkill /PID 1234 /F', 'kill 1234  (kill -9 to force)'],
  ['Memory usage', 'Task Manager → Performance', 'free -h  /  vmstat 1'],
  ['Disk space', 'Get-PSDrive  /  dir', 'df -h  /  du -sh *'],
  ['Open files / handles', 'Resource Monitor  /  handle.exe', 'lsof -p 1234'],
  ['Trace system calls', 'Process Monitor (Sysinternals)', 'strace -p 1234'],
  ['CPU info', 'systeminfo', 'lscpu  /  nproc'],
  ['Change priority', 'start /low app.exe', 'nice -n 10 cmd  /  renice'],
  ['Services', 'services.msc  /  sc query', 'systemctl status nginx'],
  ['Change permissions', 'icacls file', 'chmod 644 file  /  chown'],
  ['Boot / kernel logs', 'Event Viewer', 'dmesg  /  journalctl -b'],
  ['Limits', '—', 'ulimit -a'],
];

export const PERMS: [string, string, string][] = [
  ['755', 'rwxr-xr-x', 'Programs, scripts, folders'],
  ['644', 'rw-r--r--', 'Normal files'],
  ['600', 'rw-------', 'Private files, SSH keys'],
  ['700', 'rwx------', 'Private folders'],
  ['777', 'rwxrwxrwx', 'Everyone can do everything (avoid!)'],
];

export const LATENCY: [string, string, string][] = [
  ['CPU register', '< 1 ns', 'a blink'],
  ['L1 cache', '~1 ns', '1 second'],
  ['L2 / L3 cache', '~4–40 ns', '4–40 seconds'],
  ['RAM', '~100 ns', '~2 minutes'],
  ['NVMe SSD read', '~20–100 µs', '~6 hours to 1 day'],
  ['HDD seek', '~5–10 ms', '~2–4 months'],
  ['Network round trip (same city)', '~1–10 ms', 'weeks to months'],
];

export const DEADLOCK: [string, string, string][] = [
  ['Mutual exclusion', 'Only one can hold the resource', 'Make resources shareable (rarely possible)'],
  ['Hold and wait', 'Hold one, wait for another', 'Ask for everything at once'],
  ['No preemption', 'Can’t take a resource away', 'Allow timeouts / try-lock and back off'],
  ['Circular wait', 'A waits for B, B waits for A', 'Always lock in the same global order ✓'],
];

export const SYNC: [string, string, string][] = [
  ['Mutex', 'One thread at a time in the critical section', 'Protect shared data'],
  ['Spinlock', 'Busy-wait instead of sleeping', 'Very short waits in kernels'],
  ['Semaphore', 'A counter of available permits', 'Limit concurrency (e.g. 5 DB connections)'],
  ['Condition variable', 'Sleep until a condition is signalled', 'Producer–consumer queues'],
  ['Read–write lock', 'Many readers OR one writer', 'Read-heavy caches'],
  ['Atomic ops', 'Hardware-guaranteed single step', 'Counters, flags (compare-and-swap)'],
];
