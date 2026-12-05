import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Files & directories (topology) ───────────────────────── */
const filesDirectories: Lesson = {
  id: 'os-files-directories',
  title: 'Files & Directories',
  minutes: 10,
  level: 'Beginner',
  summary: 'A file is a named box of data that stays on the disk. Directories arrange files into a tree, and programs open files through the OS.',
  bigIdea: 'A file system is like a library: files are books, directories are shelves and sections, a path is the directions to a book, and a file descriptor is the borrowing ticket you get at the desk.',
  learn: [
    'What a file is: a name, its data and its metadata',
    'How directories form a tree starting at the root',
    'The difference between absolute and relative paths',
    'What a file descriptor (or handle) is',
    'How programs use open, read, write and close',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'process', x: 100, y: 220, label: 'Notes app', sub: 'PID 812', info: 'A user program. It cannot touch the disk directly; it asks the kernel with system calls.' },
      { id: 'kernel', kind: 'kernel', x: 300, y: 220, label: 'Kernel', sub: 'VFS', info: 'The Virtual File System layer gives one API (open/read/write/close) for every kind of file system.' },
      { id: 'disk', kind: 'disk', x: 300, y: 370, label: 'Disk', info: 'Where file data and metadata actually live, as numbered blocks.' },
      { id: 'root', kind: 'file', x: 500, y: 90, label: '/', sub: 'root', info: 'The top of the directory tree on Linux and macOS. Windows has one tree per drive (C:\\, D:\\).' },
      { id: 'home', kind: 'file', x: 420, y: 220, label: 'sam', sub: '/home/sam', info: 'A user’s home directory. On Windows: C:\\Users\\Sam. On macOS: /Users/sam.' },
      { id: 'etc', kind: 'file', x: 620, y: 220, label: 'etc', sub: '/etc', info: 'System configuration files live here on Linux.' },
      { id: 'notes', kind: 'file', x: 420, y: 350, label: 'notes.txt', sub: '2 KB', info: 'A regular file: a name plus bytes plus metadata.' },
      { id: 'hosts', kind: 'file', x: 620, y: 350, label: 'hosts', sub: '/etc/hosts', info: 'A small config file mapping names to IP addresses.' },
    ],
    links: [
      { from: 'app', to: 'kernel', label: 'syscalls' },
      { from: 'kernel', to: 'disk' },
      { from: 'kernel', to: 'root', dashed: true },
      { from: 'root', to: 'home' },
      { from: 'root', to: 'etc' },
      { from: 'home', to: 'notes' },
      { from: 'etc', to: 'hosts' },
      { from: 'disk', to: 'notes', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Remember',
      tag: 'problem',
      title: 'Where does your work go when the power is off?',
      body:
        'You write a story in your notes app, then switch off the computer. **RAM** (the computer’s working memory) forgets everything when the power goes. So how is your story still there tomorrow? It was saved to the **disk** (storage that keeps data with no power) as a **file**.',
      analogy: 'Think of RAM as a whiteboard that gets wiped every night. The disk is a library, where books stay on the shelves for years.',
      deeper:
        'RAM is **volatile**: its contents vanish without power. Persistent storage (SSD, HDD, flash) keeps data, but it only offers a big array of numbered **blocks**.\n\nThe OS adds the **file** abstraction on top: a named, persistent sequence of bytes. Programs never deal with blocks, sectors or device commands; they ask the kernel to read and write files by name.',
      scene: {
        active: ['app', 'disk'],
        hide: ['root', 'home', 'etc', 'notes', 'hosts'],
        notes: [{ at: 'disk', text: 'Keeps data\nwith power off', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'A file',
      tag: 'concept',
      title: 'What is a file?',
      body:
        'A **file** has three parts. Its **name**, like notes.txt. Its **data**, the actual words or pictures inside. And its **metadata** (facts about the file): its size, who owns it, and when it was last changed. The OS keeps all three for you.',
      analogy: 'It’s like a library book: the title on the spine, the story inside, and the card at the back that says who owns it and when it was last borrowed.',
      deeper:
        'To the kernel, a regular file is an **untyped byte sequence**; the `.txt` extension is just part of the name (Windows uses it to choose an app; Linux tools often sniff content with `file`).\n\nMetadata includes size, owner (UID/GID), permissions, timestamps (`atime`, `mtime`, `ctime`; birth time on newer systems), and link count. See it with `stat notes.txt` on Linux/macOS, or `Get-Item notes.txt | Format-List *` in PowerShell.',
      scene: {
        active: ['notes'],
        tables: [
          {
            title: '$ stat notes.txt',
            cols: ['Field', 'Value'],
            rows: [
              ['Name', 'notes.txt'],
              ['Size', '2,048 bytes'],
              ['Owner', 'sam'],
              ['Modified', 'today 09:14'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Tree',
      tag: 'concept',
      title: 'Directories make a tree',
      body:
        'Thousands of files in one heap would be a mess. So we group them in **directories** (folders). A directory can hold files and other directories. Everything starts at the top, called the **root**, written `/` on Linux and Mac. On Windows, each drive has its own root, like `C:\\`.',
      analogy: 'A library has sections, the sections have shelves, and the shelves hold books. You always start from the front door.',
      deeper:
        'A **directory** is a special file whose content is a list of entries (name → file). Nesting gives a **tree** (strictly a graph once links exist).\n\nLinux follows the **Filesystem Hierarchy Standard**: `/home` (users), `/etc` (config), `/usr` (programs), `/var` (logs, data), `/tmp`, `/dev` (devices), `/proc` (process info). Windows uses per-volume trees (`C:\\Windows`, `C:\\Users`, `C:\\Program Files`). Explore with `ls -la`, `tree`, or `dir` on Windows.',
      scene: {
        active: ['root', 'home', 'etc'],
        hot: ['root-home', 'root-etc', 'home-notes', 'etc-hosts'],
      },
    },
    {
      label: 'Paths',
      tag: 'concept',
      title: 'A path is the directions to a file',
      body:
        'A **path** tells the OS how to reach a file. An **absolute path** starts from the root: `/home/sam/notes.txt`. It works from anywhere. A **relative path** starts from where you are now. If you are already in `/home/sam`, just `notes.txt` is enough. Two dots, `..`, mean “go up one level”.',
      analogy: 'An absolute path is the full directions from the library’s front door. A relative path is “two shelves to your left”, which only works if you know where you’re standing.',
      deeper:
        'Absolute paths start at `/` (or a drive like `C:\\`, or a UNC path `\\\\server\\share`). Relative paths resolve against the process’s **current working directory** (`pwd`, `cd`). `.` is the current directory and `..` the parent.\n\nThe kernel resolves a path by walking it one component at a time, checking permissions on each directory. Linux separates with `/`; Windows accepts both `\\` and `/`. Most paths are limited to 4,096 bytes on Linux (`PATH_MAX`), and 260 characters on Windows unless long paths are enabled.',
      callout: { kind: 'tip', text: 'In your code, build paths with a helper like `path.join` or `pathlib`, so they work on Windows, Mac and Linux.' },
      scene: {
        active: ['notes'],
        hot: ['kernel-root', 'root-home', 'home-notes'],
        packets: [{ path: ['app', 'kernel', 'root', 'home', 'notes'], label: '/home/sam/notes.txt', tone: 'req' }],
      },
    },
    {
      label: 'open()',
      tag: 'technique',
      title: 'Opening a file gets you a ticket',
      body:
        'A program can’t grab the disk itself. It asks the **kernel** (the boss part of the OS) with `open("notes.txt")`. The kernel finds the file, checks you’re allowed to use it, and hands back a small number, like 3. That number is a **file descriptor**: your ticket for this open file.',
      analogy: 'At the library desk you ask for a book. The librarian checks your card, then gives you ticket number 3. From now on, you just say “ticket 3”.',
      deeper:
        '`open()` resolves the path, checks permissions, creates an **open file description** (current offset, access mode, flags), and returns the lowest free **file descriptor**, a small integer indexing the process’s fd table.\n\nfds 0, 1 and 2 are pre-opened: **stdin**, **stdout**, **stderr**. On Windows, `CreateFile()` returns a **HANDLE** instead. List a process’s open files with `ls -l /proc/<pid>/fd`, `lsof -p <pid>`, or Sysinternals **Process Explorer** / `handle.exe` on Windows.',
      scene: {
        active: ['app', 'kernel'],
        hot: ['app-kernel'],
        packets: [
          { path: ['app', 'kernel'], label: 'open("notes.txt")', tone: 'req' },
          { path: ['kernel', 'app'], label: 'fd = 3', tone: 'res', delay: 1.4 },
        ],
        tables: [
          {
            title: 'Notes app’s fd table',
            cols: ['fd', 'Points to'],
            rows: [
              ['0', 'keyboard (stdin)'],
              ['1', 'screen (stdout)'],
              ['2', 'screen (stderr)'],
              ['3', 'notes.txt'],
            ],
            hi: [3],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'read / write',
      tag: 'technique',
      title: 'Reading and writing bytes',
      body:
        'Now the program says `read(3, ...)`: “give me some bytes from ticket 3”. The kernel fetches them from the disk and copies them to the program. `write(3, ...)` sends bytes the other way. The kernel remembers your place in the file, like a bookmark, so the next read carries on from there.',
      analogy: 'With your ticket, you read the book page by page. The librarian keeps a bookmark in it, so you always continue where you stopped.',
      deeper:
        '`read(fd, buf, n)` returns up to n bytes and advances the file **offset**; `write(fd, buf, n)` writes at the offset (or at the end with `O_APPEND`). `lseek()` moves the offset.\n\nWrites usually land in the **page cache** in RAM and reach the disk later. Call `fsync(fd)` (or `FlushFileBuffers` on Windows) when the data must survive a crash. Trace the calls of any program with `strace -e trace=openat,read,write,close cat notes.txt`.',
      scene: {
        active: ['kernel', 'disk'],
        hot: ['disk-notes', 'kernel-disk', 'app-kernel'],
        packets: [
          { path: ['app', 'kernel'], label: 'read(3)', tone: 'req' },
          { path: ['disk', 'kernel', 'app'], label: '“Dear diary…”', tone: 'data', delay: 1.2 },
        ],
      },
    },
    {
      label: 'close()',
      tag: 'technique',
      title: 'Close it when you’re done',
      body:
        'When the program finishes, it calls `close(3)`. The ticket is handed back, and number 3 can be reused. Closing matters! Each program can only hold a limited number of open files. A program that forgets to close them eventually gets the error “too many open files”.',
      analogy: 'Return your ticket when you finish the book. If you keep hundreds of tickets in your pocket, the librarian stops giving you more.',
      deeper:
        '`close(fd)` frees the descriptor and drops a reference to the open file description. Leaked descriptors hit the per-process limit (`ulimit -n`, often 1,024 soft) and fail with `EMFILE` “Too many open files”.\n\nCount a process’s fds with `ls /proc/<pid>/fd | wc -l`. Use language helpers that close automatically: Python `with open(...)`, Java try-with-resources, C# `using`, Go `defer f.Close()`. Note that `close()` does not guarantee the data is on disk; that is `fsync()`’s job.',
      callout: { kind: 'warn', text: '“Too many open files” almost always means a program forgot to close something, not that the limit is too small.' },
      scene: {
        active: ['app'],
        packets: [{ path: ['app', 'kernel'], label: 'close(3)', tone: 'ctrl' }],
        tables: [
          {
            title: 'Notes app’s fd table',
            cols: ['fd', 'Points to'],
            rows: [
              ['0', 'keyboard (stdin)'],
              ['1', 'screen (stdout)'],
              ['2', 'screen (stderr)'],
              ['3', '(free)'],
            ],
            hi: [3],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Everything',
      tag: 'example',
      title: 'On Linux, almost everything is a file',
      body:
        'Linux has a neat idea: many things that are not really files act like files. Your keyboard, the screen, a network connection, even facts about running programs. You open, read and write them the same way. For example, reading `/proc/cpuinfo` tells you about your **CPU** (the computer’s brain).',
      analogy: 'Imagine a library where even the clock and the noticeboard can be “borrowed” with a ticket and read like a book. One set of rules for everything.',
      deeper:
        'UNIX’s “everything is a file” design means the same fd API covers regular files, directories, devices (`/dev/sda`, `/dev/null`, `/dev/urandom`), pipes, sockets, and pseudo-files in `/proc` and `/sys`.\n\nTry `cat /proc/meminfo`, `cat /proc/$$/status`, or `echo hi > /dev/null`. Windows has a similar idea with kernel **object handles** (files, pipes, events, processes), and device paths like `\\\\.\\PhysicalDrive0`.',
      scene: {
        active: ['root', 'etc', 'hosts'],
        packets: [{ path: ['app', 'kernel', 'root', 'etc', 'hosts'], label: 'open("/etc/hosts")', tone: 'req' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A file = a name + data + metadata, kept on the disk.\n- Directories form a tree that starts at the root.\n- Absolute paths start at the root; relative paths start where you are.\n- `open` gives you a file descriptor, a small number like 3.\n- Then `read`, `write`, and always `close`.',
      deeper:
        '- Files are persistent byte sequences with metadata (`stat`).\n- Directories map names to files; Linux has one tree from `/`, Windows one per volume.\n- Paths resolve component by component from `/` or the CWD.\n- `open` → fd (Windows: HANDLE); fds 0–2 are stdin/stdout/stderr.\n- `read`/`write` move an offset; `close` frees the fd; `fsync` makes data durable.',
      scene: { active: ['app', 'kernel', 'disk', 'root', 'home', 'etc', 'notes', 'hosts'] },
    },
  ],
  devNotes: [
    'Always close files and sockets deterministically (`with`, `using`, try-with-resources, `defer`); fd leaks are a classic cause of production outages.',
    'Raise `ulimit -n` (or `LimitNOFILE=` in systemd units) for servers handling many connections, but fix leaks first.',
    'Never build paths by string concatenation; use `pathlib`, `path.join` or `Path.Combine`, and validate user input against path traversal (`../../etc/passwd`).',
    'Use `strace -f -e trace=file` (Linux), `dtruss` (macOS) or Process Monitor (Windows) to see exactly which files a program opens.',
  ],
  interview: [
    {
      q: 'What is a file descriptor?',
      a: 'A small non-negative integer that indexes a per-process table maintained by the kernel. Each entry points to an open file description holding the offset, access mode and a reference to the inode. `open()` returns the lowest unused fd; 0, 1 and 2 are stdin, stdout and stderr. Child processes inherit fds across `fork()`, which is how shell redirection and pipes work.',
    },
    {
      q: 'Does `write()` returning successfully mean the data is on disk?',
      a: 'No. `write()` usually copies data into the kernel page cache and returns; the kernel flushes it later (typically within ~30 s on Linux). If the machine crashes first, the data is lost. To make it durable call `fsync()`/`fdatasync()` (or open with `O_SYNC`); for a new file, also fsync the containing directory so the directory entry persists.',
    },
    {
      q: 'What is the difference between an absolute and a relative path, and why can relative paths cause bugs?',
      a: 'An absolute path starts at the root (`/` or `C:\\`); a relative path is resolved against the process’s current working directory. Bugs appear when a service is started from a different directory than the developer expected, for example by systemd, cron or an IDE, so relative paths point somewhere else. Resolve paths relative to the executable or config instead.',
    },
  ],
  pitfalls: [
    'Assuming the file extension defines the file type; to the OS it is just part of the name.',
    'Forgetting to close files in loops or error paths, leading to “Too many open files”.',
    'Hard-coding `\\` or `/` separators instead of using the platform’s path library.',
  ],
};

/* ───────────────────────── Lesson: File systems (topology with block tables) ───────────────────────── */
const fileSystems: Lesson = {
  id: 'os-file-systems',
  title: 'How File Systems Organise the Disk',
  minutes: 12,
  level: 'Intermediate',
  summary: 'A disk is just millions of numbered blocks. A file system keeps the records that say which blocks belong to which file, under which name.',
  bigIdea: 'A file system is like a library catalogue: the shelves are full of numbered boxes, and catalogue cards say which boxes make up each book.',
  learn: [
    'Why a disk needs a file system at all',
    'The FAT idea: a chain of block numbers',
    'What an inode is, and how directories point to inodes',
    'The difference between hard links and soft links',
    'Common file systems (ext4, NTFS, APFS) and what mounting means',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'dir', kind: 'file', x: 100, y: 110, label: 'photos/', sub: 'cat.jpg → #42', info: 'A directory: a list of (name → inode number) entries.' },
      { id: 'inode', kind: 'db', x: 330, y: 110, label: 'Inode #42', sub: 'size, owner, blocks', info: 'The file’s record: type, size, permissions, owner, timestamps, link count and where its data blocks are. No name!' },
      { id: 'blocks', kind: 'disk', x: 330, y: 250, label: 'Data blocks', sub: '7, 8, 12', info: 'The actual bytes of the file, stored in 4 KB blocks that need not be next to each other.' },
      { id: 'hard', kind: 'file', x: 100, y: 250, label: 'kitty.jpg', sub: 'hard link → #42', info: 'A second name for the same inode. Both names are equal; neither is the “original”.' },
      { id: 'soft', kind: 'file', x: 330, y: 380, label: 'cat-link', sub: 'symlink', info: 'A tiny file whose content is a path: “photos/cat.jpg”. It breaks if that path is removed.' },
      { id: 'vfs', kind: 'kernel', x: 560, y: 250, label: 'Kernel VFS', sub: 'mount table', info: 'The Virtual File System glues many file systems into one tree.' },
      { id: 'usb', kind: 'disk', x: 560, y: 380, label: 'USB stick', sub: 'exFAT', info: 'A second file system, mounted at /mnt/usb (or shown as drive E: on Windows).' },
    ],
    links: [
      { from: 'dir', to: 'inode' },
      { from: 'inode', to: 'blocks' },
      { from: 'hard', to: 'inode' },
      { from: 'soft', to: 'dir', label: 'by name', dashed: true },
      { from: 'vfs', to: 'blocks' },
      { from: 'vfs', to: 'usb', label: 'mount', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Blocks',
      tag: 'problem',
      title: 'A disk is just numbered boxes',
      body:
        'To the computer, a disk is a giant row of numbered **blocks** (small boxes of 4 KB each). Box 0, box 1, box 2, all the way to millions. The disk has no idea what a “file” or “folder” is. Something must remember which boxes hold your cat photo. That something is the **file system**.',
      analogy: 'Imagine a warehouse full of identical numbered boxes and no labels. Without a catalogue, you would never find your book again.',
      deeper:
        'Block devices expose fixed-size **logical blocks** (LBA addressing; 512-byte or 4 KB sectors). The **file system** is the on-disk data structure that maps names to files and files to blocks, tracks free space, and stores metadata.\n\nYou create one with `mkfs.ext4 /dev/sdb1`, Windows `format` / Disk Management, or macOS Disk Utility. `lsblk -f` shows each partition’s file system.',
      scene: {
        active: ['blocks'],
        hide: ['dir', 'inode', 'hard', 'soft', 'usb'],
        tables: [
          {
            title: 'Raw disk blocks',
            cols: ['Block', 'Contents'],
            rows: [
              ['7', 'ÿØÿà JFIF…'],
              ['8', '…more bytes…'],
              ['9', '(free)'],
              ['12', '…end of photo'],
            ],
          },
        ],
      },
    },
    {
      label: 'FAT',
      tag: 'concept',
      title: 'The FAT idea: follow the chain',
      body:
        'One old and simple trick is the **FAT** (File Allocation Table). It is a big list with one line per block. Each line says “the next block of this file is…”. To read a file, you start at its first block and follow the chain to the end. USB sticks and SD cards still use this idea today.',
      analogy: 'It’s like a treasure hunt: box 7 has a note saying “go to box 8”, box 8 says “go to box 12”, and box 12 says “the end”.',
      deeper:
        '**FAT** (FAT12/16/32, and **exFAT** for large removable media) stores a table with one entry per cluster. A directory entry holds the name and **first cluster**; each FAT entry holds the next cluster number, or an end-of-chain marker.\n\nIt is simple and universally supported (cameras, TVs, consoles), but random access means walking the chain, there are no Unix permissions, FAT32 caps files at 4 GB, and there is no journaling.',
      scene: {
        active: ['blocks'],
        hide: ['inode', 'hard', 'soft', 'usb'],
        tables: [
          {
            title: 'FAT: cat.jpg starts at 7',
            cols: ['Block', 'Next'],
            rows: [
              ['7', '8'],
              ['8', '12'],
              ['9', 'free'],
              ['12', 'END'],
            ],
            hi: [0, 1, 3],
          },
        ],
      },
    },
    {
      label: 'Inode',
      tag: 'concept',
      title: 'Inodes: a card for every file',
      body:
        'Linux file systems use an **inode** (index node) for each file. It is like a record card. It stores the file’s size, owner, permissions, dates and a list of which blocks hold its data. Surprise: the card does not hold the file’s name! Names are kept somewhere else.',
      analogy: 'Each book has a catalogue card with a number on it. The card lists the boxes, the owner and the date, but not the title. Titles live in a separate index.',
      deeper:
        'An **inode** stores type, mode (permissions), UID/GID, size, timestamps, **link count**, and block pointers. ext4 uses **extents** (start block + length) instead of individual pointers, so a large contiguous file needs only a few entries.\n\nInodes are numbered and fixed in number on ext4 (`df -i` shows usage; running out means “No space left on device” even with free bytes). See an inode with `ls -i` and `stat`. NTFS’s equivalent is a record in the **MFT** (Master File Table).',
      callout: { kind: 'key', text: 'The inode holds everything about a file except its name. Directories hold the names.' },
      scene: {
        active: ['inode', 'blocks'],
        hide: ['hard', 'soft', 'usb'],
        hot: ['inode-blocks'],
        tables: [
          {
            title: 'Inode #42',
            cols: ['Field', 'Value'],
            rows: [
              ['Type', 'regular file'],
              ['Size', '10 KB'],
              ['Owner', 'sam  rw-r--r--'],
              ['Links', '1'],
              ['Blocks', '7, 8, 12'],
            ],
            hi: [4],
          },
        ],
      },
    },
    {
      label: 'Directories',
      tag: 'concept',
      title: 'A directory is a list of names and numbers',
      body:
        'So where do names live? In **directories**. A directory is just a small list: “cat.jpg is inode 42”, “dog.jpg is inode 57”. To open `photos/cat.jpg`, the OS looks up cat.jpg in the list, finds inode 42, then reads the blocks listed on that card.',
      analogy: 'The library’s index says “The Cat Book: card 42”. You go to card 42, and it tells you which boxes to open.',
      deeper:
        'A directory’s data is a set of **directory entries** (name → inode number, plus type). ext4 indexes large directories with an **HTree** (hashed B-tree) so lookups stay fast with millions of entries.\n\nPath resolution walks this repeatedly: `/` (inode 2 on ext4) → `photos` → `cat.jpg`. The kernel caches results in the **dentry cache**, so repeated lookups skip the disk entirely.',
      scene: {
        active: ['dir', 'inode', 'blocks'],
        hide: ['hard', 'soft', 'usb'],
        hot: ['dir-inode', 'inode-blocks'],
        packets: [{ path: ['dir', 'inode', 'blocks'], label: 'cat.jpg → #42', tone: 'req' }],
      },
    },
    {
      label: 'Hard link',
      tag: 'technique',
      title: 'Hard links: two names, one file',
      body:
        'Because names are separate, one file can have two names! A **hard link** is a second name that points to the same inode. Change the photo through either name, and both see the change. The file is only deleted when its last name is removed. The inode counts its names for this.',
      analogy: 'It’s like listing one book under two titles in the index. Both lines point to card 42. The book only leaves the library when both lines are crossed out.',
      deeper:
        '`ln photos/cat.jpg kitty.jpg` adds a directory entry pointing to inode 42 and bumps its **link count** to 2 (`ls -l` shows it in the second column). `rm` really calls `unlink()`; the inode and blocks are freed only when the link count hits 0 **and** no process still has it open.\n\nLimits: hard links cannot cross file systems and usually cannot point to directories. NTFS supports them too (`mklink /H`).',
      scene: {
        active: ['hard', 'dir', 'inode'],
        hide: ['soft', 'usb'],
        hot: ['hard-inode', 'dir-inode'],
        packets: [{ path: ['hard', 'inode', 'blocks'], label: 'kitty.jpg → #42', tone: 'req' }],
        notes: [{ at: 'inode', text: 'Link count: 2', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Soft link',
      tag: 'technique',
      title: 'Soft links: a signpost to a name',
      body:
        'A **soft link** (or symlink) is different. It is a tiny file that just holds a path, like a signpost saying “go to photos/cat.jpg”. It can point anywhere, even to another disk. But if cat.jpg is deleted or moved, the signpost points at nothing. It becomes a **broken link**.',
      analogy: 'It’s a sticky note in the library saying “see shelf 5, The Cat Book”. If that book is moved, the note sends you to an empty space.',
      deeper:
        '`ln -s photos/cat.jpg cat-link` creates a **symbolic link**: its own inode, whose content is the target path. The kernel follows it during path resolution (up to 40 hops on Linux, then `ELOOP`).\n\nSymlinks can cross file systems and point to directories, but dangle if the target vanishes (`ls -l` shows `cat-link -> photos/cat.jpg`). Windows has symlinks (`mklink`, `mklink /D`), **junctions**, and Explorer `.lnk` shortcuts, which are just files that Explorer interprets. macOS also has Finder aliases.',
      callout: { kind: 'tip', text: 'Hard link = a second name for the same file. Soft link = a note with the path written on it.' },
      scene: {
        active: ['soft', 'dir'],
        hide: ['usb'],
        hot: ['soft-dir', 'dir-inode'],
        packets: [{ path: ['soft', 'dir', 'inode'], label: '“photos/cat.jpg”', tone: 'ctrl' }],
      },
    },
    {
      label: 'Types',
      tag: 'example',
      title: 'ext4, NTFS, APFS and friends',
      body:
        'Each OS has a favourite file system. Linux usually uses **ext4**. Windows uses **NTFS**. Macs and iPhones use **APFS**. USB sticks often use **exFAT**, because every computer can read it. They all solve the same puzzle: names, cards and boxes. They just differ in extra features.',
      analogy: 'Different libraries use different catalogue systems. They all help you find books, but some add extras like alarms or backup copies.',
      deeper:
        '- **ext4**: Linux default; inodes, extents, journaling, files up to 16 TB. **XFS** (RHEL default) and **btrfs** (Fedora, openSUSE) are common alternatives.\n- **NTFS**: Windows; MFT records, ACLs, journaling, alternate data streams, compression. **ReFS** for servers.\n- **APFS**: Apple; copy-on-write, snapshots, native encryption, clones.\n- **exFAT/FAT32**: removable media, maximum compatibility.\n\nCheck yours: `df -T`, `lsblk -f`, `fsutil fsinfo volumeinfo C:`, or `diskutil info /`.',
      scene: {
        active: ['vfs', 'blocks', 'usb'],
        hide: ['hard', 'soft'],
        tables: [
          {
            title: 'Popular file systems',
            cols: ['FS', 'Used by'],
            rows: [
              ['ext4', 'Linux'],
              ['NTFS', 'Windows'],
              ['APFS', 'macOS, iOS'],
              ['exFAT', 'USB sticks, SD cards'],
            ],
          },
        ],
      },
    },
    {
      label: 'Mount',
      tag: 'technique',
      title: 'Mounting: plugging a disk into the tree',
      body:
        'When you plug in a USB stick, its files must appear somewhere. On Linux and Mac, the OS **mounts** it: it attaches the stick’s whole tree onto an empty folder, like `/mnt/usb`. On Windows, it gets a drive letter instead, like `E:`. Before you pull it out, **eject** it so the last bytes get saved.',
      analogy: 'It’s like a mobile library van parking at the side door. Its shelves become part of the library until the van drives away.',
      deeper:
        '`mount /dev/sdb1 /mnt/usb` attaches a file system at a **mount point**; the kernel’s **VFS** layer routes path lookups under that directory to the exFAT driver. `findmnt` or `mount` lists mounts; `/etc/fstab` (or systemd mount units) defines boot-time mounts; `umount` flushes and detaches.\n\nWindows assigns drive letters, but can also mount volumes into empty NTFS folders. Always unmount or eject first, because written data may still be in the page cache.',
      callout: { kind: 'warn', text: 'Pulling out a USB stick without ejecting can lose or damage the last files you saved.' },
      scene: {
        active: ['vfs', 'usb'],
        hide: ['hard', 'soft'],
        hot: ['vfs-usb'],
        packets: [{ path: ['usb', 'vfs'], label: 'mount /mnt/usb', tone: 'ctrl' }],
        tables: [
          {
            title: '$ df -h',
            cols: ['Filesystem', 'Size', 'Mounted on'],
            rows: [
              ['/dev/nvme0n1p2', '476G', '/'],
              ['/dev/sdb1', '58G', '/mnt/usb'],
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
        '- A disk is numbered blocks; the file system keeps track of them.\n- FAT follows a chain of block numbers.\n- An inode is a file’s record card; directories hold the names.\n- Hard link = second name; soft link = signpost with a path.\n- ext4, NTFS, APFS, exFAT; mounting adds a disk to the tree.',
      deeper:
        '- File systems map names → files → blocks, and track free space.\n- FAT: linked cluster chains; simple, limited.\n- Unix FS: directory entries → **inode** (metadata + extents); names live only in directories.\n- Hard links share an inode (link count); symlinks store a path and can dangle.\n- VFS mounts many file systems into one namespace (`mount`, `/etc/fstab`, drive letters).',
      scene: { active: ['dir', 'inode', 'blocks', 'hard', 'soft', 'vfs', 'usb'] },
    },
  ],
  devNotes: [
    '`df -h` full but you deleted big files? A process may still hold them open; find them with `lsof +L1` and restart that process.',
    '“No space left on device” with free space usually means **inode exhaustion** (`df -i`), often from millions of tiny cache or session files.',
    'Renames within one file system are atomic (`rename()`); write to a temp file, fsync, then rename for safe config/file updates.',
    'Use symlinks for version switching (`current -> releases/v42`); swap them atomically with `ln -sfn` or rename.',
  ],
  interview: [
    {
      q: 'What is an inode, and what does it not contain?',
      a: 'An inode is the on-disk record for a file: type, permissions, owner/group, size, timestamps, link count and pointers or extents to its data blocks. It does **not** contain the file name; names live in directory entries that map name → inode number. That separation is what makes hard links possible.',
    },
    {
      q: 'Explain the difference between a hard link and a symbolic link.',
      a: 'A **hard link** is another directory entry pointing to the same inode; all names are equal, the data lives until the link count drops to zero, and it cannot cross file systems or (normally) target directories. A **symbolic link** is a separate small file containing a path; it can cross file systems and point to directories, but breaks if the target moves or is deleted.',
    },
    {
      q: 'You deleted a 50 GB log file but `df` still shows the disk full. Why?',
      a: '`rm` only removes the directory entry. If a process (e.g. the logging daemon) still has the file open, the inode and its blocks stay allocated until the last descriptor is closed. Find it with `lsof +L1` or `ls -l /proc/*/fd | grep deleted`, then restart or signal the process, or truncate via `/proc/<pid>/fd/<n>`.',
    },
  ],
  pitfalls: [
    'Thinking a file’s name is stored in the file itself; it lives in the directory.',
    'Copying a directory tree full of symlinks without `-a`/`-L` and ending up with broken or duplicated links.',
    'Formatting a shared USB drive as ext4 or NTFS and finding another OS (or a TV) can’t write to it; use exFAT for portability.',
  ],
};

/* ───────────────────────── Lesson: HDD vs SSD (topology) ───────────────────────── */
const hddVsSsd: Lesson = {
  id: 'os-hdd-vs-ssd',
  title: 'Hard Disks vs SSDs',
  minutes: 10,
  level: 'Beginner',
  summary: 'Hard disks store data on spinning platters read by a moving arm; SSDs store it in flash chips with no moving parts. That one difference changes speed, lifespan and how the OS treats them.',
  bigIdea: 'A hard disk is like a record player whose arm must swing to each song, while an SSD is like a wall of light switches you can flip instantly.',
  learn: [
    'How a spinning hard disk reads data',
    'What seek time and rotational latency mean',
    'How the elevator (SCAN) idea speeds up a hard disk',
    'How an SSD works: flash, wear levelling and TRIM',
    'What NVMe is, and which drive to choose',
  ],
  metrics: ['Random read', 'Moving parts'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'app', x: 100, y: 220, label: 'Apps', info: 'Programs asking to read and write files.' },
      { id: 'kernel', kind: 'kernel', x: 300, y: 220, label: 'Kernel', sub: 'I/O scheduler', info: 'Queues, merges and orders block requests before sending them to the device.' },
      { id: 'hdd', kind: 'disk', x: 540, y: 110, label: 'HDD', sub: '7,200 RPM', info: 'Magnetic platters spinning at 5,400–15,000 RPM, with read/write heads on a moving arm.' },
      { id: 'ssd', kind: 'disk', x: 540, y: 330, label: 'SATA SSD', sub: '~550 MB/s', info: 'NAND flash behind a controller, on the older SATA interface built for hard disks.' },
      { id: 'nvme', kind: 'disk', x: 720, y: 220, label: 'NVMe SSD', sub: 'PCIe', info: 'Flash on the PCIe bus with the NVMe protocol: up to ~14 GB/s on PCIe 5.0 and thousands of queues.' },
    ],
    links: [
      { from: 'app', to: 'kernel' },
      { from: 'kernel', to: 'hdd', label: 'SATA' },
      { from: 'kernel', to: 'ssd', label: 'SATA' },
      { from: 'kernel', to: 'nvme', label: 'PCIe' },
    ],
  },
  steps: [
    {
      label: 'Slow?',
      tag: 'problem',
      title: 'Why does storage feel so slow?',
      body:
        'Reading from **RAM** (working memory) is almost instant. Reading from storage is much slower, and some drives are far slower than others. An old **HDD** (hard disk drive) can be 100 times slower than an **SSD** (solid-state drive) for small reads. Why such a big gap? Let’s look inside.',
      analogy: 'Picture fetching a song: one friend has to find the record and move the needle, the other just flips a switch.',
      deeper:
        'For random 4 KB reads, typical 2026 numbers:\n\n- HDD: ~100–200 IOPS, ~5–10 ms each\n- SATA SSD: ~50–100k IOPS, ~0.1 ms\n- NVMe SSD: 500k–1M+ IOPS, ~20–80 µs\n\nSequential throughput differs less (HDD ~200–280 MB/s, SATA SSD ~550 MB/s, NVMe 3–14 GB/s). The gap for random I/O comes from **mechanics**.',
      scene: {
        active: ['hdd', 'ssd', 'nvme'],
        tables: [
          {
            title: 'One small random read',
            cols: ['Drive', 'Time'],
            rows: [
              ['RAM', '0.0001 ms'],
              ['NVMe SSD', '~0.05 ms'],
              ['SATA SSD', '~0.1 ms'],
              ['HDD', '~8 ms'],
            ],
            hi: [3],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Inside HDD',
      tag: 'concept',
      title: 'Inside a hard disk',
      body:
        'A hard disk has shiny metal discs called **platters**. They spin very fast, about 120 times every second. A tiny **head** on a moving arm floats just above them, reading magnetic spots. To read your file, the arm must swing to the right ring, then wait for the right spot to spin past.',
      analogy: 'It’s a record player. The needle has to move to the right song, and then the record has to turn to the right spot.',
      deeper:
        'An HDD has 1–10 **platters** on a spindle (5,400–7,200 RPM for desktop and NAS drives, 10k–15k for old enterprise drives). Data sits in concentric **tracks**; the same track across platters forms a **cylinder**. An actuator arm moves all heads together, flying nanometres above the surface.\n\nCapacity is cheap (20–30+ TB per drive with CMR/SMR and HAMR), but every random access has a mechanical cost.',
      scene: {
        active: ['hdd'],
        dim: ['ssd', 'nvme'],
        hot: ['kernel-hdd'],
        notes: [{ at: 'hdd', text: 'Spins 120× a second\narm swings in and out', tone: 'ctrl', pos: 'right' }],
      },
      metrics: { 'Moving parts': 'HDD: yes' },
    },
    {
      label: 'Seek + spin',
      tag: 'concept',
      title: 'Two kinds of waiting',
      body:
        'Each read has two waits. First, **seek time**: the arm swings to the right ring, about 4 to 9 milliseconds. Then **rotational latency**: waiting for the spot to spin under the head. At 7,200 turns a minute, that’s about 4 milliseconds on average. Together, that’s roughly 8 milliseconds every time you jump to a new place.',
      analogy: 'First you move the needle across the record. Then you wait for the record to turn until your song’s first note is under it.',
      deeper:
        'Access time ≈ **seek** + **rotational latency** + transfer.\n\n- Seek: average ~4–9 ms (track-to-track ~0.5 ms).\n- Rotation: one turn at 7,200 RPM = 60/7,200 s = 8.33 ms; average wait half a turn = **4.17 ms**.\n- Transfer of 4 KB: microseconds.\n\nSo random I/O tops out around 1 / ~8–12 ms ≈ **100–150 IOPS**. Sequential reads avoid both waits, which is why HDDs still stream large files well.',
      scene: {
        active: ['hdd'],
        dim: ['ssd', 'nvme'],
        tables: [
          {
            title: 'One HDD read (7,200 RPM)',
            cols: ['Part', 'Time'],
            rows: [
              ['Seek (move arm)', '~4.5 ms'],
              ['Spin to spot', '~4.2 ms'],
              ['Read 4 KB', '~0.02 ms'],
              ['Total', '~8.7 ms'],
            ],
            hi: [3],
            corner: 'tl',
          },
        ],
        packets: [{ path: ['kernel', 'hdd'], label: 'read block', tone: 'req', speed: 2.5 }],
      },
      metrics: { 'Random read': 'HDD ≈ 8 ms' },
    },
    {
      label: 'Elevator',
      tag: 'technique',
      title: 'The elevator trick',
      body:
        'Programs ask for blocks in a messy order: ring 98, then 14, then 122, then 37. Jumping back and forth wastes time. So the OS sorts the requests and sweeps the arm in one direction, then back, like a lift visiting floors in order. This is called **SCAN**, or the elevator algorithm.',
      analogy: 'A lift doesn’t zoom from floor 9 to 1 to 8. It goes up, stopping at each floor on the way, then comes back down.',
      deeper:
        '**Disk scheduling** reorders pending requests to cut seek distance. Example: head at 53, queue 98, 183, 37, 122, 14, 124, 65, 67.\n\n- **FCFS**: 640 cylinders of movement.\n- **SSTF** (shortest seek first): 236, but can starve far requests.\n- **SCAN** (elevator), moving toward 0 first: 53→37→14→0, then 65→67→98→122→124→183 = **236**, with no starvation.\n- **C-SCAN / LOOK** variants give fairer waits.\n\nLinux today uses `mq-deadline` or `bfq` for HDDs; drive firmware also reorders with NCQ.',
      callout: { kind: 'tip', text: 'Sorting requests helps spinning disks a lot. SSDs have no arm, so sorting barely matters.' },
      scene: {
        active: ['kernel', 'hdd'],
        hot: ['kernel-hdd'],
        tables: [
          {
            title: 'Head at ring 53',
            cols: ['Order', 'Rings visited'],
            rows: [
              ['As asked', '98, 183, 37, 122, 14…'],
              ['Elevator', '37, 14, then 65, 67, 98…'],
            ],
            hi: [1],
            corner: 'tl',
          },
        ],
        packets: [
          { path: ['kernel', 'hdd'], label: '37, 14', tone: 'req' },
          { path: ['kernel', 'hdd'], label: '65, 67, 98', tone: 'req', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Inside SSD',
      tag: 'concept',
      title: 'Inside an SSD: no moving parts',
      body:
        'An **SSD** stores data in **flash memory** chips, like a giant USB stick. There is no arm and nothing spins. Any block can be reached in about the same tiny time. So jumping all over the drive costs almost nothing. SSDs are also silent, use less power and don’t mind being dropped.',
      analogy: 'Instead of a record player, imagine a wall of light switches. You can flip switch 5, then switch 900, instantly. No needle to move.',
      deeper:
        'SSDs use **NAND flash** (TLC and QLC are most common in 2026) organised as **pages** (~16 KB) inside **erase blocks** (several MB). A controller runs the **FTL** (flash translation layer), mapping logical blocks to physical pages, with a DRAM or host-memory cache.\n\nQuirk: flash cannot overwrite in place. Writes go to fresh pages, old pages are marked stale, and **garbage collection** later erases whole blocks. That is why heavy writes can slow down a full drive.',
      scene: {
        active: ['ssd'],
        dim: ['hdd'],
        hot: ['kernel-ssd'],
        packets: [
          { path: ['kernel', 'ssd'], label: 'block 5', tone: 'req' },
          { path: ['kernel', 'ssd'], label: 'block 900', tone: 'req', delay: 0.3 },
        ],
      },
      metrics: { 'Random read': 'SSD ≈ 0.1 ms', 'Moving parts': 'SSD: none' },
    },
    {
      label: 'Wear',
      tag: 'concept',
      title: 'Wear levelling: sharing out the work',
      body:
        'Flash cells wear out. Each one can only be rewritten a few thousand times. If the same spot was used again and again, it would die early. So the SSD’s tiny computer spreads writes evenly over all the cells. This is **wear levelling**. In practice, a normal SSD lasts many years.',
      analogy: 'If everyone always flipped the same light switch, it would break first. So you take turns using different switches, and they all last longer.',
      deeper:
        'NAND endures roughly 1,000–3,000 **P/E cycles** (TLC) or fewer (QLC). The FTL does dynamic and static **wear levelling**, keeps spare capacity (**over-provisioning**), and corrects bit errors with LDPC codes.\n\nEndurance is rated in **TBW** (terabytes written) or DWPD. A 1 TB consumer drive is often rated 600 TBW: about 300 GB a day for 5 years. Check health with `smartctl -a /dev/nvme0` (Percentage Used) or `Get-PhysicalDisk | Get-StorageReliabilityCounter` on Windows.',
      scene: {
        active: ['ssd', 'nvme'],
        dim: ['hdd'],
        notes: [{ at: 'ssd', text: 'Spread writes\nacross all cells', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'TRIM',
      tag: 'technique',
      title: 'TRIM: telling the SSD what’s free',
      body:
        'When you delete a file, the OS just marks its blocks as free in its own records. The SSD doesn’t know! It keeps carefully copying that junk around. **TRIM** is a message from the OS to the SSD: “these blocks are empty now, you can forget them”. This keeps the SSD fast.',
      analogy: 'It’s like telling the caretaker which rooms are empty, so they stop dusting and guarding rooms nobody uses.',
      deeper:
        '**TRIM** (ATA) / **Deallocate** (NVMe) / **UNMAP** (SCSI) tells the FTL which logical blocks no longer hold data, so garbage collection can skip copying them and keep free blocks ready.\n\nLinux: `fstrim.timer` runs weekly (`systemctl status fstrim.timer`; manually `sudo fstrim -av`), or mount with `discard`. Windows: **Optimize Drives** schedules ReTrim; check with `fsutil behavior query DisableDeleteNotify` (0 = TRIM on). macOS enables it for Apple SSDs automatically.',
      callout: { kind: 'warn', text: 'Never defragment an SSD the old way. It just wears it out. Windows knows this and sends TRIM instead.' },
      scene: {
        active: ['kernel', 'ssd'],
        hot: ['kernel-ssd'],
        packets: [{ path: ['kernel', 'ssd'], label: 'TRIM blocks 40–79', tone: 'ctrl' }],
      },
    },
    {
      label: 'NVMe',
      tag: 'concept',
      title: 'NVMe: a faster road for SSDs',
      body:
        'Early SSDs plugged into **SATA**, the old cable made for hard disks. It became a traffic jam. **NVMe** SSDs connect straight to **PCIe**, the computer’s fastest internal road. They can handle thousands of requests at once, on many lanes. Most new laptops use NVMe drives, often small sticks called M.2.',
      analogy: 'It’s like replacing a single-lane country road with a motorway with many lanes. The cars (requests) were always fast; now they don’t queue.',
      deeper:
        '**SATA/AHCI**: one queue of 32 commands, ~550 MB/s cap. **NVMe**: up to 64K queues × 64K commands, typically one queue per CPU core, so no lock contention, over PCIe 4.0 (~7 GB/s) or 5.0 (~14 GB/s).\n\nBecause NVMe needs little reordering, Linux usually uses the `none` scheduler for it. Check: `cat /sys/block/nvme0n1/queue/scheduler`, list drives with `nvme list` or `lsblk -d -o NAME,ROTA,MODEL` (ROTA=0 means non-rotational).',
      scene: {
        active: ['nvme'],
        dim: ['hdd'],
        hot: ['kernel-nvme'],
        packets: [
          { path: ['kernel', 'nvme'], label: 'req 1', tone: 'req' },
          { path: ['kernel', 'nvme'], label: 'req 2', tone: 'req', delay: 0.2 },
          { path: ['kernel', 'nvme'], label: 'req 3', tone: 'req', delay: 0.4 },
          { path: ['nvme', 'kernel'], label: 'done', tone: 'res', delay: 1.4 },
        ],
      },
      metrics: { 'Random read': 'NVMe ≈ 0.05 ms' },
    },
    {
      label: 'Choose',
      tag: 'tradeoff',
      title: 'Which drive should you pick?',
      body:
        'SSDs are much faster, quieter and tougher. Put your **OS** and apps on one. Hard disks are cheaper for each terabyte, so they still make sense for storing lots of photos, videos and backups. Many people use both: a fast SSD for work, a big HDD for storage.',
      analogy: 'Keep the switches for songs you play every day, and the big record collection in the cupboard for the rest.',
      deeper:
        '- **NVMe SSD**: boot drive, databases, VMs, build machines, anything latency-sensitive.\n- **SATA SSD**: upgrades for older machines.\n- **HDD**: bulk, sequential, cold data (NAS, backups, media), at a fraction of the cost per TB.\n\nIn the cloud this maps to volume types (e.g. AWS gp3/io2 SSD vs st1/sc1 HDD). Benchmark with `fio` rather than trusting marketing numbers, and remember QLC SSDs slow down once their SLC cache fills during long writes.',
      scene: {
        active: ['nvme', 'hdd'],
        dim: ['ssd'],
        tables: [
          {
            title: 'Quick comparison',
            cols: ['', 'HDD', 'NVMe SSD'],
            rows: [
              ['Speed', 'slow', 'very fast'],
              ['Cost per TB', 'low', 'higher'],
              ['Noise', 'whirrs', 'silent'],
              ['Best for', 'big archives', 'OS & apps'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- HDDs spin; an arm must move, so random reads take about 8 ms.\n- Seek time + rotational latency = the waiting.\n- The elevator trick sorts requests for hard disks.\n- SSDs use flash with no moving parts; wear levelling and TRIM keep them healthy.\n- NVMe connects SSDs over fast PCIe.',
      deeper:
        '- HDD access = seek + rotational latency (4.17 ms avg at 7,200 RPM) → ~100–200 IOPS.\n- Disk scheduling: FCFS, SSTF, SCAN/LOOK; Linux `mq-deadline`, `bfq`, `none`.\n- SSD: NAND + FTL, out-of-place writes, garbage collection, wear levelling, TBW ratings.\n- TRIM/Deallocate keeps GC efficient (`fstrim`, Optimize Drives).\n- NVMe: PCIe, deep multi-queue design, 500k+ IOPS.',
      scene: { active: ['app', 'kernel', 'hdd', 'ssd', 'nvme'] },
    },
  ],
  devNotes: [
    'Design for the drive: many small random writes are fine on NVMe but crippling on HDD; batch and append (log-structured) for spinning disks.',
    'Measure with `fio` and watch `iostat -x 1` (`r_await`, `w_await`, `%util`); `%util` near 100 on an NVMe drive does not necessarily mean it is saturated, since it serves requests in parallel.',
    'Check SSD health in production with `smartctl` / `nvme smart-log`; alert on Percentage Used and media errors.',
    'Cloud disks are network-attached with IOPS/throughput caps; a “slow disk” is often a provisioned limit, not hardware.',
  ],
  interview: [
    {
      q: 'Why are random reads so much slower than sequential reads on an HDD?',
      a: 'Each random read pays a **seek** (moving the arm, ~4–9 ms) plus **rotational latency** (half a revolution on average, ~4.2 ms at 7,200 RPM). Sequential reads pay that once and then stream data at ~200+ MB/s as the track passes under the head. That caps random I/O at roughly 100–200 IOPS, versus hundreds of thousands on an SSD.',
    },
    {
      q: 'What is TRIM and why does an SSD need it?',
      a: 'Flash cannot overwrite in place; the FTL writes to new pages and later garbage-collects erase blocks. Without TRIM the SSD thinks deleted data is still valid and keeps copying it during GC, increasing write amplification and slowing writes. TRIM/Deallocate lets the OS tell the drive which logical blocks are free. Linux runs `fstrim` weekly; Windows uses Optimize Drives.',
    },
    {
      q: 'Explain the SCAN (elevator) disk scheduling algorithm and its advantage over SSTF.',
      a: 'SCAN moves the head in one direction servicing requests in order until the end (or the last request, for LOOK), then reverses, like an elevator. SSTF always picks the nearest request, which minimises seek time but can starve requests far from the head. SCAN gives similar total movement with bounded waiting; C-SCAN returns to the start for more uniform waits.',
    },
  ],
  pitfalls: [
    'Defragmenting SSDs or running old “optimiser” tools that cause pointless writes.',
    'Comparing drives only by sequential MB/s; most real workloads are dominated by small random I/O and latency.',
    'Filling an SSD to 99%: garbage collection has no free space to work with, and write speed collapses.',
  ],
};

/* ───────────────────────── Lesson: Journaling & RAID (topology with zones) ───────────────────────── */
const journalingRaid: Lesson = {
  id: 'os-journaling-raid',
  title: 'Journaling, RAID & Backups',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Computers crash and disks die. Journaling and copy-on-write keep a file system tidy after a crash, RAID keeps working when a disk fails, and backups save you from everything else.',
  bigIdea: 'Protecting data is like baking for a party: you write the recipe steps in a notebook before you start (journaling), you bake extra cakes in case one is dropped (RAID), and you still keep a spare in the freezer at a friend’s house (backups).',
  learn: [
    'What can go wrong when power fails mid-write',
    'How journaling and copy-on-write file systems recover',
    'RAID 0, 1, 5 and 10 in simple words',
    'Why RAID is not a backup',
    'The 3-2-1 backup rule',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'app', kind: 'app', x: 90, y: 220, label: 'Editor', info: 'Saves a document: that means updating data blocks, the inode and free-space records.' },
      { id: 'fs', kind: 'kernel', x: 250, y: 220, label: 'File system', sub: 'ext4', info: 'Turns one “save” into several separate disk writes.' },
      { id: 'journal', kind: 'file', x: 250, y: 370, label: 'Journal', sub: 'write-ahead log', info: 'A small area where the file system writes what it is about to do before doing it.' },
      { id: 'raid', kind: 'server', x: 420, y: 220, label: 'RAID layer', sub: 'mdadm', info: 'Software (Linux md, Windows Storage Spaces) or a hardware controller that spreads data across disks.' },
      { id: 'd1', kind: 'disk', x: 570, y: 100, label: 'Disk 1' },
      { id: 'd2', kind: 'disk', x: 720, y: 160, label: 'Disk 2' },
      { id: 'd3', kind: 'disk', x: 570, y: 340, label: 'Disk 3' },
      { id: 'd4', kind: 'disk', x: 720, y: 280, label: 'Disk 4' },
      { id: 'backup', kind: 'cloud', x: 420, y: 370, label: 'Backup', sub: 'off-site', info: 'A separate copy, in another place, that a mistake on the main system cannot touch.' },
    ],
    links: [
      { from: 'app', to: 'fs' },
      { from: 'fs', to: 'journal' },
      { from: 'fs', to: 'raid' },
      { from: 'raid', to: 'd1' },
      { from: 'raid', to: 'd2' },
      { from: 'raid', to: 'd3' },
      { from: 'raid', to: 'd4' },
      { from: 'raid', to: 'backup', dashed: true, label: 'nightly' },
    ],
  },
  steps: [
    {
      label: 'Power cut',
      tag: 'problem',
      title: 'The power goes off in the middle of saving',
      body:
        'You click Save. The computer starts writing your file to the disk. Halfway through, the power goes out! Now part of the file is new and part is old. Worse, the file system’s own records might be half-updated too. When the computer starts again, things could be broken.',
      analogy: 'Imagine you are halfway through baking when the oven switches off. Some cake is baked, some is raw, and you can’t remember which steps you did.',
      deeper:
        'A single logical operation, like appending to a file, needs several block writes: the **data** blocks, the **inode** (size, mtime, extents) and the **free-space bitmap**. Disks only guarantee that individual sectors are written atomically, and caches may reorder writes.\n\nA crash between them leaves the file system **inconsistent**: blocks marked used but owned by nobody, or an inode pointing at garbage.',
      scene: {
        active: ['app', 'fs'],
        hide: ['journal', 'backup'],
        packets: [{ path: ['app', 'fs', 'raid', 'd1'], label: 'save…', tone: 'data', lost: true }],
        notes: [{ at: 'fs', text: 'Power cut!\nhalf written', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Why bad',
      tag: 'concept',
      title: 'Half-finished updates confuse the disk',
      body:
        'Saving one file means changing several places on the disk: the file’s data, its record card, and the list of free blocks. If only some of these change, the records disagree. Old computers had to check the whole disk after a crash to fix this. On big disks, that took hours.',
      analogy: 'It’s like the recipe card saying “cake done” while the cake is still raw. Someone has to check every tray in the kitchen to sort it out.',
      deeper:
        'Before journaling, recovery meant running **fsck** (or `chkdsk` on Windows) to scan every inode, directory and bitmap and repair inconsistencies. Its cost grows with the size of the file system, not the size of the damage, so multi-terabyte volumes could take hours to come back.\n\nFile systems like ext2 and FAT32 still need this. Modern ones avoid it with **journaling** or **copy-on-write**.',
      scene: {
        active: ['fs', 'd1'],
        hide: ['journal', 'backup'],
        tables: [
          {
            title: 'After the crash',
            cols: ['Record', 'State'],
            rows: [
              ['Data blocks', 'new ✓'],
              ['Inode (size)', 'old ✗'],
              ['Free-block list', 'old ✗'],
            ],
            hi: [1, 2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Journal',
      tag: 'technique',
      title: 'Journaling: write the plan first',
      body:
        'A **journaling** file system first writes a short note in a special area called the **journal**: “I am about to change these three things”. Only then does it make the changes. After a crash, it reads the journal. Finished plans are redone, unfinished ones are thrown away. Recovery takes seconds, not hours.',
      analogy: 'Before baking, you write each step in a notebook and tick it when done. After a power cut, you just check the notebook to see exactly where you were.',
      deeper:
        '**Write-ahead logging**: write a transaction (the blocks to change) to the journal, write a **commit** record, then checkpoint the changes to their real locations. On mount after a crash, committed transactions are **replayed**; uncommitted ones are discarded.\n\next4 journals metadata by default (`data=ordered`: data is written before the metadata commit); `data=journal` logs data too. NTFS uses `$LogFile`; XFS and APFS-era HFS+ journal as well. Disk cache **flush/FUA** barriers keep the order honest.',
      callout: { kind: 'key', text: 'Journaling = write down what you’re going to do, then do it. A crash can never leave you guessing.' },
      scene: {
        active: ['fs', 'journal'],
        hide: ['backup'],
        hot: ['fs-journal'],
        packets: [
          { path: ['fs', 'journal'], label: '1. plan', tone: 'ctrl' },
          { path: ['fs', 'raid', 'd1'], label: '2. do it', tone: 'data', delay: 1.3 },
          { path: ['fs', 'journal'], label: '3. done ✓', tone: 'ok', delay: 3.6 },
        ],
      },
    },
    {
      label: 'Copy-on-write',
      tag: 'technique',
      title: 'Copy-on-write: never scribble over the old copy',
      body:
        'Another trick is **copy-on-write**. The file system never changes data in place. It writes the new version somewhere empty. When that is safely done, it switches one pointer from old to new in a single step. A crash leaves either the full old version or the full new one. Never a mix.',
      analogy: 'You bake a fresh cake on a new plate. Only when it is perfect do you swap it onto the party table. If something goes wrong, the old cake is still there.',
      deeper:
        '**CoW** file systems (**btrfs**, **ZFS**, **APFS**, Windows **ReFS**) write modified blocks to new locations and update parent pointers up to a new root, which is committed atomically. The old tree remains valid until it is freed.\n\nBonuses: cheap **snapshots** (keep old roots: `btrfs subvolume snapshot`, `zfs snapshot`, Time Machine local snapshots), clones, and end-to-end **checksums** that detect silent corruption (ZFS scrubs). The cost: fragmentation and extra write amplification for databases and VM images.',
      scene: {
        active: ['fs', 'd3'],
        hide: ['backup'],
        packets: [{ path: ['fs', 'raid', 'd3'], label: 'new copy', tone: 'data' }],
        notes: [{ at: 'd1', text: 'Old copy kept\nuntil switch', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'RAID 0',
      tag: 'concept',
      title: 'RAID 0: split it for speed',
      body:
        'Journaling protects against crashes, but what if a disk breaks? **RAID** groups several disks to act as one. **RAID 0** splits each file into pieces and puts them on different disks. Both disks work at once, so it’s fast. But if either disk dies, every file is ruined.',
      analogy: 'Two bakers each make half of every cake. Twice as quick! But if one baker goes home sick, no cake is ever finished.',
      deeper:
        '**RAID 0 (striping)**: data split into chunks (e.g. 512 KB) alternated across N disks. Capacity N×, throughput up to N×, **zero redundancy**: one failure loses the whole array, so failure risk is *higher* than a single disk.\n\nUse only for scratch or fully reproducible data. Create with `mdadm --create /dev/md0 --level=0 --raid-devices=2 /dev/sdb /dev/sdc`; Windows Storage Spaces calls it “Simple”.',
      scene: {
        active: ['raid', 'd1', 'd2'],
        dim: ['d3', 'd4'],
        hide: ['backup'],
        hot: ['raid-d1', 'raid-d2'],
        zones: [{ label: 'RAID 0', x: 520, y: 45, w: 265, h: 365, tone: 'data' }],
        packets: [
          { path: ['fs', 'raid', 'd1'], label: 'part A', tone: 'data' },
          { path: ['fs', 'raid', 'd2'], label: 'part B', tone: 'data', delay: 0.2 },
        ],
      },
    },
    {
      label: 'RAID 1',
      tag: 'concept',
      title: 'RAID 1: keep two copies',
      body:
        '**RAID 1** writes the same data to two disks, like twins. If one disk dies, the other has everything, and the computer keeps working. You swap the broken disk and it copies itself back. The cost: two disks only hold as much as one.',
      analogy: 'Two bakers each bake the whole cake. If one drops theirs, you still have a full cake.',
      deeper:
        '**RAID 1 (mirroring)**: every write goes to all members; reads can be served by either. Survives the loss of all but one disk. Usable capacity = one disk (50% with two).\n\nRebuild = copying the survivor to the replacement. Check status with `cat /proc/mdstat` or `mdadm --detail /dev/md0`; Windows Storage Spaces calls it a two-way “Mirror”. Common for boot drives and small servers.',
      scene: {
        active: ['raid', 'd1', 'd2'],
        dim: ['d3', 'd4'],
        hide: ['backup'],
        hot: ['raid-d1', 'raid-d2'],
        zones: [{ label: 'RAID 1 (mirror)', x: 520, y: 45, w: 265, h: 365, tone: 'ok' }],
        packets: [
          { path: ['fs', 'raid', 'd1'], label: 'copy 1', tone: 'ok' },
          { path: ['fs', 'raid', 'd2'], label: 'copy 2', tone: 'ok' },
        ],
      },
    },
    {
      label: 'RAID 5',
      tag: 'concept',
      title: 'RAID 5: a clever spare piece',
      body:
        '**RAID 5** needs at least 3 disks. Data is split across them, plus one extra piece called **parity** (a small sum that can rebuild a missing piece). If any one disk dies, the missing part is worked out from the others. You lose only one disk’s worth of space. But if two disks die, everything is lost.',
      analogy: 'Three friends each write down two numbers and their total. If one friend loses their page, you can work out the missing number from the total.',
      deeper:
        '**RAID 5**: block-level striping with distributed **XOR parity** (P = A ⊕ B). Usable capacity N−1 disks; tolerates **one** failure. Writes are slower (read-modify-write of parity).\n\nRisk: rebuilding a large array reads every surviving sector for hours, and a second failure or unreadable sector during the rebuild loses data. For big HDDs, **RAID 6** (two parity blocks, survives two failures) or RAID 10 is preferred. ZFS’s equivalents are RAID-Z1/Z2/Z3.',
      callout: { kind: 'warn', text: 'Rebuilding a big RAID 5 can take a day, and a second failure during that time loses everything.' },
      scene: {
        active: ['raid', 'd1', 'd2', 'd3'],
        dim: ['d4'],
        hide: ['backup'],
        hot: ['raid-d1', 'raid-d2', 'raid-d3'],
        zones: [{ label: 'RAID 5', x: 520, y: 45, w: 265, h: 365, tone: 'ctrl' }],
        packets: [
          { path: ['fs', 'raid', 'd1'], label: 'A', tone: 'data' },
          { path: ['fs', 'raid', 'd2'], label: 'B', tone: 'data' },
          { path: ['fs', 'raid', 'd3'], label: 'parity A⊕B', tone: 'ctrl' },
        ],
      },
    },
    {
      label: 'RAID 10',
      tag: 'concept',
      title: 'RAID 10: copies and speed together',
      body:
        '**RAID 10** uses 4 disks. It makes two mirrored pairs, like RAID 1, and splits data across the pairs, like RAID 0. So it is fast and safe. It can survive one broken disk in each pair. The price: you only get half the total space.',
      analogy: 'Two teams of two bakers. Each team bakes half the cakes, and inside each team both bakers make the same cake. Quick, and one drop per team is fine.',
      deeper:
        '**RAID 10 (1+0)**: stripe across mirrored pairs. Usable capacity 50%; survives one failure per mirror pair; good random-write performance with no parity calculation; fast rebuilds (just copy the partner).\n\nIt is the usual choice for databases and VM hosts. Rule of thumb: RAID 1/10 for performance and fast recovery, RAID 6 / RAID-Z2 for capacity-efficient bulk storage.',
      scene: {
        active: ['raid', 'd1', 'd2', 'd3', 'd4'],
        hide: ['backup'],
        hot: ['raid-d1', 'raid-d2', 'raid-d3', 'raid-d4'],
        zones: [{ label: 'RAID 10', x: 520, y: 45, w: 265, h: 365, tone: 'req' }],
        tables: [
          {
            title: 'RAID at a glance',
            cols: ['Level', 'Disks', 'Survives', 'Space'],
            rows: [
              ['0', '2+', '0 fails', '100%'],
              ['1', '2', '1 fail', '50%'],
              ['5', '3+', '1 fail', 'N−1'],
              ['10', '4+', '1 per pair', '50%'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Backups',
      tag: 'tradeoff',
      title: 'RAID is not a backup',
      body:
        'RAID protects against a broken disk. It does not protect against mistakes! If you delete a file, RAID deletes it from every disk, instantly. A virus, a fire or a thief takes all the disks at once. So you still need **backups**: extra copies kept somewhere else. Use the **3-2-1 rule**.',
      analogy: 'Extra bakers won’t help if someone tips the whole table over. That’s why you keep a spare cake in a freezer at a friend’s house.',
      deeper:
        'RAID gives **availability**, not **recoverability**: deletions, corruption, ransomware, bugs and site disasters replicate to every member.\n\n**3-2-1 rule**: 3 copies of your data, on 2 different media, with 1 off-site (and ideally one **immutable** or offline copy against ransomware). Tools: `rsync`, `restic`, `borg`, ZFS `send/recv`, Windows File History, macOS Time Machine, cloud object storage with versioning and object lock. Snapshots help, but live on the same system. **Test restores regularly**; an untested backup is a hope, not a plan.',
      callout: { kind: 'key', text: '3-2-1: three copies, two kinds of storage, one far away.' },
      scene: {
        active: ['backup', 'raid'],
        hot: ['raid-backup'],
        zones: [{ label: 'RAID array', x: 520, y: 45, w: 265, h: 365, tone: 'ok' }],
        packets: [{ path: ['raid', 'backup'], label: 'nightly copy', tone: 'ok' }],
        notes: [{ at: 'backup', text: 'Safe from deletes,\nviruses and fires', tone: 'ok', pos: 'left' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A crash mid-save can leave the disk’s records half updated.\n- Journaling writes the plan first; copy-on-write never overwrites.\n- RAID 0 is fast but fragile; RAID 1 mirrors; RAID 5 uses parity; RAID 10 mixes both.\n- RAID is not a backup.\n- Follow 3-2-1: three copies, two kinds, one far away.',
      deeper:
        '- Multi-block updates are not atomic; old FSes needed full `fsck`.\n- Journaling (ext4, NTFS, XFS) = write-ahead log + replay; CoW (btrfs, ZFS, APFS, ReFS) = atomic root switch, snapshots, checksums.\n- RAID 0 striping (no redundancy), 1 mirroring, 5/6 parity (rebuild risk), 10 striped mirrors.\n- RAID = availability; backups = recoverability. 3-2-1, immutable copies, tested restores.',
      scene: {
        active: ['fs', 'journal', 'raid', 'd1', 'd2', 'd3', 'd4', 'backup'],
        zones: [{ label: 'RAID array', x: 520, y: 45, w: 265, h: 365, tone: 'ok' }],
      },
    },
  ],
  devNotes: [
    'Journaling protects file system **metadata**, not your application’s data; databases still need their own WAL and `fsync()` to be crash-safe.',
    'For a safe file update: write to a temp file, `fsync` it, `rename()` over the original, then `fsync` the directory.',
    'Monitor arrays (`/proc/mdstat`, `zpool status`, `mdadm --monitor`); a degraded RAID that nobody notices is one failure from data loss.',
    'Automate restore tests; measure RPO (how much data you can lose) and RTO (how long recovery takes) for every important system.',
  ],
  interview: [
    {
      q: 'How does a journaling file system recover after a crash?',
      a: 'Updates are grouped into transactions and written to the journal first, followed by a commit record; only then are they written to their final locations. On remount, the file system replays committed transactions and discards incomplete ones, so metadata is consistent within seconds, with no full `fsck`. ext4’s default `data=ordered` journals metadata only but writes data before committing the metadata that references it.',
    },
    {
      q: 'Compare RAID 5 and RAID 10.',
      a: '**RAID 5** stripes data with distributed parity: N−1 usable capacity, survives one failure, but writes pay a parity penalty and rebuilds on large disks are slow and risky. **RAID 10** stripes across mirrored pairs: 50% capacity, fast writes, quick rebuilds, and survives one failure per pair. Databases usually prefer RAID 10; capacity-heavy storage often uses RAID 6 or RAID-Z2.',
    },
    {
      q: 'Why isn’t RAID a backup?',
      a: 'RAID protects against device failure by keeping redundant copies in sync, so it also instantly replicates deletions, corruption, ransomware encryption and software bugs, and it lives in the same box and building. Backups are independent, versioned copies, ideally off-site and immutable, that let you restore to an earlier point in time.',
    },
  ],
  pitfalls: [
    'Using RAID 0 for anything you can’t rebuild from scratch.',
    'Having backups but never testing a restore, then discovering they were incomplete.',
    'Assuming snapshots on the same pool are backups; if the pool dies, so do the snapshots.',
    'Disabling write barriers or using drives with volatile write caches and no power-loss protection, which breaks journaling guarantees.',
  ],
};

/* ───────────────────────── Lesson: Permissions (topology) ───────────────────────── */
const permissions: Lesson = {
  id: 'os-permissions',
  title: 'File Permissions & Users',
  minutes: 11,
  level: 'Beginner',
  summary: 'The OS decides who may read, change or run each file, based on users, groups and permission bits. Giving each person only what they need keeps everyone safe.',
  bigIdea: 'File permissions are like keys in a school: the owner of a classroom has every key, their team has some, visitors have almost none, and the caretaker has a master key.',
  learn: [
    'What users and groups are',
    'What the r, w and x permissions mean for owner, group and others',
    'How to read `ls -l` and decode `chmod 755`',
    'What root and Administrator can do, plus ACLs and setuid',
    'The principle of least privilege',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'alice', kind: 'user', x: 100, y: 80, label: 'alice', sub: 'owner', info: 'UID 1001. Owns report.txt.' },
      { id: 'bob', kind: 'user', x: 100, y: 200, label: 'bob', sub: 'group: team', info: 'UID 1002. A member of the group “team”, like alice.' },
      { id: 'guest', kind: 'user', x: 100, y: 320, label: 'guest', sub: 'others', info: 'UID 1003. Not the owner and not in the group: counts as “others”.' },
      { id: 'kernel', kind: 'kernel', x: 300, y: 200, label: 'Kernel', sub: 'permission check', info: 'On every open(), compares the caller’s UID/GIDs with the file’s owner, group and mode bits.' },
      { id: 'file', kind: 'file', x: 500, y: 200, label: 'report.txt', sub: '-rw-r-----', info: 'Owner alice, group team. Owner can read+write, group can read, others nothing.' },
      { id: 'root', kind: 'user', x: 300, y: 340, label: 'root', sub: 'UID 0', info: 'The superuser. Bypasses ordinary permission checks.' },
      { id: 'passwd', kind: 'app', x: 500, y: 70, label: 'passwd', sub: 'setuid root', info: '/usr/bin/passwd is owned by root and has the setuid bit, so it runs with root’s rights.' },
      { id: 'shadow', kind: 'file', x: 700, y: 70, label: '/etc/shadow', sub: 'root only', info: 'Holds password hashes. Readable only by root.' },
    ],
    links: [
      { from: 'alice', to: 'kernel' },
      { from: 'bob', to: 'kernel' },
      { from: 'guest', to: 'kernel' },
      { from: 'root', to: 'kernel' },
      { from: 'kernel', to: 'file' },
      { from: 'kernel', to: 'passwd', dashed: true },
      { from: 'passwd', to: 'shadow' },
    ],
  },
  steps: [
    {
      label: 'Shared PC',
      tag: 'problem',
      title: 'Many people, one computer',
      body:
        'Alice, Bob and a guest all use the same computer. Alice writes a private report. Should Bob be able to read it? Should the guest be able to delete it? Of course not! The OS needs rules about **who** may do **what** to each file. These rules are called **permissions**.',
      analogy: 'Think of a school building. Not everyone should have the key to every classroom, the staff room or the head teacher’s office.',
      deeper:
        'Multi-user operating systems enforce **access control** on every resource. On Linux and macOS this is mainly the POSIX model: each file has an owner, a group and mode bits, optionally extended by ACLs. Windows uses **security descriptors** with ACLs on NTFS.\n\nEven on a single-user laptop this matters: system services run as different users, so a compromised web browser or daemon cannot freely change system files.',
      scene: {
        active: ['alice', 'bob', 'guest', 'file'],
        hide: ['root', 'passwd', 'shadow'],
        notes: [{ at: 'file', text: 'Who may read it?\nWho may change it?', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Users',
      tag: 'concept',
      title: 'Users and groups',
      body:
        'Every person (and many programs) gets a **user** account with a number, like 1001. Users can be put into **groups**, like “team”. A file has one owner and one group. So for any file, you are either the **owner**, in its **group**, or one of the **others**. Here, Alice owns the report and Bob is in her team.',
      analogy: 'In school, each pupil has a name badge (user), and belongs to a class (group). A classroom belongs to one teacher and one class.',
      deeper:
        'Linux identifies users by **UID** and groups by **GID** (`/etc/passwd`, `/etc/group`, or a directory service like LDAP/AD). A process carries its real and effective UID/GID plus supplementary groups; check with `id` (e.g. `uid=1002(bob) gid=1002(bob) groups=1002(bob),1050(team)`).\n\nManage with `useradd`, `usermod -aG team bob`, `groups`, `chown alice:team report.txt`. Windows uses **SIDs** for users and groups (`whoami /all`).',
      scene: {
        active: ['alice', 'bob'],
        hide: ['root', 'passwd', 'shadow'],
        zones: [{ label: 'group: team', x: 30, y: 30, w: 145, h: 245, tone: 'req' }],
      },
    },
    {
      label: 'rwx',
      tag: 'concept',
      title: 'Read, write, execute',
      body:
        'There are three permissions. **r** (read) lets you look inside. **w** (write) lets you change it. **x** (execute) lets you run it as a program. Each is set separately for the owner, the group, and others. That makes 9 yes/no switches per file.',
      analogy: 'A classroom key might let you look through the window (read), rearrange the desks (write), or switch on the projector (execute).',
      deeper:
        'Mode bits form three triplets: **user (u)**, **group (g)**, **other (o)**, each with r, w, x.\n\nOn **directories** the meanings change: `r` = list names, `w` = create/delete/rename entries (so deleting a file depends on the *directory’s* w, not the file’s), `x` = enter it and use names inside (needed to reach anything below). The kernel checks only one class: if you are the owner, only the user bits apply, even if group bits are more generous.',
      scene: {
        active: ['file'],
        hide: ['root', 'passwd', 'shadow'],
        tables: [
          {
            title: 'report.txt  rw- r-- ---',
            cols: ['Who', 'r', 'w', 'x'],
            rows: [
              ['owner (alice)', '✓', '✓', '–'],
              ['group (team)', '✓', '–', '–'],
              ['others', '–', '–', '–'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Check',
      tag: 'technique',
      title: 'The kernel checks every time',
      body:
        'Each time someone opens a file, the **kernel** (the boss part of the OS) checks the rules. Bob is in the team, and the team may read. So Bob can read the report. The guest is “others”, with no permissions. The kernel says no: **Permission denied**.',
      analogy: 'The school caretaker checks your badge at every door. Your class can come in. A visitor is politely turned away.',
      deeper:
        'On `open()`, the kernel compares the process’s effective UID with the file owner, then its GIDs with the file group, then falls back to “other”, and checks the requested access (`O_RDONLY` needs r, `O_WRONLY` needs w) against that class. It also needs `x` on every directory in the path. Failure returns `EACCES` (“Permission denied”).\n\nRead the bits with `ls -l`: `-rw-r----- 1 alice team 2048 report.txt`. The first character is the type (`-` file, `d` directory, `l` symlink).',
      scene: {
        active: ['kernel', 'bob', 'guest'],
        hide: ['root', 'passwd', 'shadow'],
        hot: ['bob-kernel', 'kernel-file'],
        packets: [
          { path: ['bob', 'kernel', 'file'], label: 'read ✓', tone: 'ok' },
          { path: ['guest', 'kernel'], label: 'read', tone: 'bad', delay: 1.5, lost: true },
        ],
        notes: [{ at: 'guest', text: 'Permission denied', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'chmod 755',
      tag: 'technique',
      title: 'Decoding chmod 755',
      body:
        'You change permissions with `chmod`. Often you’ll see numbers like 755. Each digit is one of owner, group, others. To make a digit, add up: read = 4, write = 2, execute = 1. So 7 = 4+2+1 = everything. 5 = 4+1 = read and run. 755: the owner can do it all; everyone else can read and run.',
      analogy: 'It’s like a secret code for keys: 4 for the window, 2 for the desks, 1 for the projector. Add them up to say which keys someone gets.',
      deeper:
        'Octal mode: r = 4, w = 2, x = 1 per triplet.\n\n- `755` = `rwxr-xr-x`: scripts, programs, directories.\n- `644` = `rw-r--r--`: normal files.\n- `640` = `rw-r-----`: report.txt above.\n- `600` = `rw-------`: private keys (`ssh` refuses keys that are group/world-readable).\n- `700` = `rwx------`: private directories like `~/.ssh`.\n\nSymbolic form: `chmod u+x script.sh`, `chmod g-w,o= file`. New files start from `0666`/`0777` minus the **umask** (usually `022`).',
      callout: { kind: 'tip', text: 'Remember the code: r = 4, w = 2, x = 1. Add them up for each of owner, group, others.' },
      scene: {
        active: ['file'],
        hide: ['root', 'passwd', 'shadow'],
        tables: [
          {
            title: 'chmod 755',
            cols: ['Digit', 'Sum', 'Means'],
            rows: [
              ['7 owner', '4+2+1', 'rwx'],
              ['5 group', '4+0+1', 'r-x'],
              ['5 others', '4+0+1', 'r-x'],
            ],
            hi: [0],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'root',
      tag: 'concept',
      title: 'root and Administrator: the master key',
      body:
        'Every system has a super user. On Linux and Mac it is **root**. On Windows it is the **Administrator**. They can open, change or delete almost anything. That power is dangerous. One wrong command can wreck the system. So normal users borrow it only for a moment, with `sudo`.',
      analogy: 'The caretaker has a master key for every door. You only ask to borrow it for a minute, when there’s a real job to do.',
      deeper:
        '**root** (UID 0) bypasses discretionary permission checks (in modern Linux, via **capabilities** like `CAP_DAC_OVERRIDE`, which can also be granted individually). `sudo` runs one command as root after checking `/etc/sudoers`; every use is logged.\n\nWindows: members of Administrators run with a filtered token, and **UAC** prompts to elevate. The built-in Administrator and `SYSTEM` accounts sit above them. macOS uses `sudo` and admin-group authorisation prompts, with SIP protecting system files even from root.',
      callout: { kind: 'warn', text: 'Don’t use your computer logged in as root or Administrator all the time. A single mistake or virus then has the master key.' },
      scene: {
        active: ['root', 'kernel', 'file'],
        hide: ['passwd', 'shadow'],
        hot: ['root-kernel', 'kernel-file'],
        packets: [{ path: ['root', 'kernel', 'file'], label: 'sudo: anything', tone: 'data' }],
      },
    },
    {
      label: 'ACLs',
      tag: 'concept',
      title: 'ACLs: extra names on the list',
      body:
        'What if Alice wants just one extra person, Carol, to edit the report? Owner, group and others aren’t enough. An **ACL** (access control list) lets you add extra rules for named people or groups: “Carol may read and write.” Windows uses ACLs for every file.',
      analogy: 'It’s like adding a name to a door’s guest list: “Carol may also come in”, without giving her a key to the whole class.',
      deeper:
        '**POSIX ACLs** extend the mode bits: `setfacl -m u:carol:rw report.txt`, view with `getfacl`. `ls -l` shows a `+` after the mode when an ACL exists. A **mask** entry caps group-class permissions.\n\n**NTFS ACLs** are richer: ordered allow/deny **ACEs** for SIDs, with fine-grained rights (read, write, modify, delete, change permissions, take ownership) and **inheritance** from parent folders. Manage with Explorer → Properties → Security, `icacls report.txt /grant carol:M`, or PowerShell `Get-Acl`/`Set-Acl`.',
      scene: {
        active: ['file', 'alice'],
        hide: ['root', 'passwd', 'shadow'],
        tables: [
          {
            title: '$ getfacl report.txt',
            cols: ['Entry', 'Perms'],
            rows: [
              ['user::alice', 'rw-'],
              ['user:carol', 'rw-'],
              ['group::team', 'r--'],
              ['other::', '---'],
            ],
            hi: [1],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'setuid',
      tag: 'technique',
      title: 'setuid: borrowing the owner’s power',
      body:
        'Bob wants to change his password. Passwords are kept in a file only root can touch. So how? The `passwd` program has a special **setuid** flag. When Bob runs it, it works with root’s powers, but only does one careful job: changing Bob’s own password.',
      analogy: 'It’s like a trusted school helper who holds the master key. You can’t borrow the key, but you can ask the helper to open your own locker.',
      deeper:
        'The **setuid** bit (`chmod u+s`, octal `4xxx`, shown as `s` in `-rwsr-xr-x`) makes an executable run with the **file owner’s** effective UID. `/usr/bin/passwd` is root-owned and setuid, so it can update `/etc/shadow` while checking that Bob only changes his own entry. **setgid** (`2xxx`) does the same for groups, and on directories makes new files inherit the group; the **sticky bit** (`1xxx`, `/tmp` is `1777`) stops users deleting others’ files.\n\nsetuid programs are prime attack targets; find them with `find / -perm -4000 -type f 2>/dev/null`.',
      scene: {
        active: ['bob', 'passwd', 'shadow'],
        hide: ['root'],
        hot: ['bob-kernel', 'kernel-passwd', 'passwd-shadow'],
        packets: [{ path: ['bob', 'kernel', 'passwd', 'shadow'], label: 'new password', tone: 'ctrl' }],
        notes: [{ at: 'passwd', text: 'Runs as root,\nfor one job only', tone: 'ctrl', pos: 'bottom' }],
      },
    },
    {
      label: 'Least privilege',
      tag: 'tradeoff',
      title: 'Give only what is needed',
      body:
        'The safest rule is the **principle of least privilege**: give each person and program only the permissions they truly need, and nothing more. A web server only needs to read its own files. If a bad person breaks in, they can then do very little harm. Never use `chmod 777` as a quick fix.',
      analogy: 'Give the dinner lady the kitchen key, not the master key. If she loses it, only the kitchen is at risk.',
      deeper:
        '**Least privilege** limits the blast radius of bugs and compromises. Practices:\n\n- Run services as dedicated unprivileged users (`www-data`, `postgres`), never root; drop privileges after binding ports, or grant only `CAP_NET_BIND_SERVICE`.\n- Avoid `777`/`666`; fix ownership with `chown` instead.\n- Use groups for shared access, ACLs for exceptions.\n- Containers: run as non-root (`USER 1000`), read-only root filesystem, drop capabilities.\n- Extra layers: SELinux/AppArmor, Windows UAC, and macOS sandboxing and TCC.',
      callout: { kind: 'key', text: 'Least privilege: everyone gets only the keys they really need.' },
      scene: {
        active: ['alice', 'bob', 'guest', 'kernel', 'file'],
        dim: ['root'],
        hide: ['passwd', 'shadow'],
        tables: [
          {
            title: 'Good defaults',
            cols: ['File', 'Mode'],
            rows: [
              ['report.txt', '640'],
              ['script.sh', '755'],
              ['~/.ssh/id_ed25519', '600'],
              ['anything', 'never 777!'],
            ],
            hi: [3],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Every file has an owner and a group; everyone else is “others”.\n- r = read, w = write, x = run (or enter, for folders).\n- `chmod 755`: add r = 4, w = 2, x = 1 for owner, group, others.\n- root and Administrator have the master key; use `sudo` sparingly.\n- ACLs add named people; setuid lets a program borrow its owner’s power.\n- Give only what is needed.',
      deeper:
        '- POSIX model: UID/GID, owner/group/other × rwx; one class is checked.\n- Directory bits: r list, w modify entries, x traverse.\n- Octal modes (`755`, `644`, `600`), umask, special bits setuid/setgid/sticky.\n- root bypasses checks (capabilities); Windows Administrators + UAC, SIDs and NTFS ACLs.\n- POSIX ACLs (`setfacl`/`getfacl`), `icacls`; least privilege everywhere.',
      scene: { active: ['alice', 'bob', 'guest', 'kernel', 'file', 'root', 'passwd', 'shadow'] },
    },
  ],
  devNotes: [
    '“Permission denied” on a file you can read? Check `x` on **every parent directory** (`namei -l /path/to/file` shows each component).',
    'Never `chmod -R 777` to fix a deploy; set the right owner (`chown -R app:app`) and modes (`find . -type d -exec chmod 755 {} +`, files 644).',
    'In Docker, files created by a root container on a bind mount end up root-owned on the host; run as a matching UID (`--user $(id -u):$(id -g)`).',
    'Secrets (keys, `.env`) should be `600` and owned by the service user; SSH and many tools refuse to use keys with looser modes.',
  ],
  interview: [
    {
      q: 'What does `chmod 750 deploy.sh` do?',
      a: 'It sets owner `rwx` (4+2+1), group `r-x` (4+1), others `---`. The owner can read, edit and run the script; group members can read and run it; everyone else has no access at all. The symbolic equivalent is `chmod u=rwx,g=rx,o= deploy.sh`.',
    },
    {
      q: 'Why can a user delete a file they have no write permission on?',
      a: 'Deleting removes a **directory entry**, so it requires write (and execute) permission on the **directory**, not the file. If you can write to the directory, you can unlink files in it regardless of their mode, unless the directory has the **sticky bit** (as `/tmp` does), which restricts deletion to the file’s owner, the directory owner or root.',
    },
    {
      q: 'What is setuid and why is it a security concern?',
      a: 'The setuid bit makes an executable run with the effective UID of its owner instead of the caller. Root-owned setuid binaries like `passwd` or `sudo` can perform privileged operations on behalf of normal users. Any bug in them (buffer overflow, unsafe environment handling, path injection) can give an attacker root, so setuid binaries are kept minimal and audited, and modern systems prefer capabilities or helper daemons.',
    },
    {
      q: 'Explain the principle of least privilege with an example.',
      a: 'Each user, process or service gets only the permissions needed for its job. For example, a web app runs as user `www-data`, can read its code (644, root-owned so it cannot modify itself), can write only to an uploads directory, and connects to the database with an account limited to its own schema. A compromise then can’t rewrite code, read other data or gain root.',
    },
  ],
  pitfalls: [
    'Using `chmod 777` to “fix” permission errors, which lets every user and every compromised process modify the file.',
    'Forgetting that the owner class is checked first: an owner with `0` bits is denied even if group/other bits allow access.',
    'Running daily work, services or containers as root/Administrator “to avoid permission problems”.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'os-files',
  num: 8,
  title: 'Files & Storage',
  blurb: 'How the OS turns a disk full of numbered blocks into named files and folders, keeps them safe from crashes and failures, and decides who may use them.',
  lessons: [filesDirectories, fileSystems, hddVsSsd, journalingRaid, permissions],
  quiz: [
    {
      q: 'Your program calls `open("notes.txt")` and gets back the number 3. What is that number?',
      options: [
        'The file’s inode number',
        'A file descriptor: the program’s ticket for the open file',
        'The number of bytes in the file',
        'The disk block where the file starts',
      ],
      answer: 1,
      explain: 'open() returns a file descriptor, an index into the process’s table of open files. 0, 1 and 2 are already taken by stdin, stdout and stderr, so the first free one is usually 3.',
    },
    {
      q: 'Where is a file’s name stored on a Linux file system such as ext4?',
      options: [
        'Inside the file’s inode',
        'At the start of the file’s first data block',
        'In the directory entry that points to the inode',
        'In the journal',
      ],
      answer: 2,
      explain: 'Inodes hold metadata and block locations but no name. Directories map names to inode numbers, which is why one inode can have several hard-link names.',
    },
    {
      q: 'You delete `photos/cat.jpg`. What happens to `cat-link`, a symbolic link pointing to it?',
      options: [
        'It still opens the photo, because it shares the inode',
        'It is deleted automatically',
        'It becomes a copy of the photo',
        'It becomes a broken (dangling) link',
      ],
      answer: 3,
      explain: 'A symlink only stores a path. When that path no longer exists, the link dangles. A hard link would still work, because it points at the inode itself.',
    },
    {
      q: 'Why does random reading on a hard disk take around 8 ms per request?',
      options: [
        'The arm must seek to the track and the platter must rotate to the right spot',
        'The flash cells must be erased first',
        'The OS has to run TRIM before each read',
        'SATA cables can only carry one bit at a time',
      ],
      answer: 0,
      explain: 'HDD access time is seek time (moving the arm) plus rotational latency (about 4.2 ms on average at 7,200 RPM). SSDs have neither, so they are far faster for random I/O.',
    },
    {
      q: 'A server uses RAID 1. Someone accidentally runs `rm -rf` on an important folder. What happens?',
      options: [
        'RAID 1 keeps the folder on the second disk',
        'The folder is deleted from both disks; only a backup can bring it back',
        'The journal automatically undoes the deletion',
        'The RAID controller blocks the command',
      ],
      answer: 1,
      explain: 'RAID mirrors every change, including deletions, instantly. It protects against disk failure, not mistakes; that is what backups (3-2-1) are for.',
    },
    {
      q: 'What does `chmod 640 report.txt` give the file’s group?',
      options: ['Read, write and execute', 'Read and write', 'Read only', 'Nothing'],
      answer: 2,
      explain: 'The digits are owner, group, others. The group digit is 4, which is read only. The owner gets 6 (read + write) and others get 0.',
    },
    {
      q: 'How does a journaling file system avoid a long disk check after a power cut?',
      options: [
        'It saves every file twice on different disks',
        'It writes nothing until the computer shuts down cleanly',
        'It turns off the disk’s cache',
        'It records planned changes in a log first, then replays or discards them after a crash',
      ],
      answer: 3,
      explain: 'Write-ahead journaling means recovery only has to replay committed transactions from the journal, taking seconds instead of scanning the whole disk with fsck.',
    },
  ],
  terms: {
    RAM: { full: 'Random Access Memory', desc: 'The computer’s fast, temporary working memory; it is wiped when the power goes off.' },
    inode: { full: 'Index node', desc: 'The on-disk record holding a file’s metadata and data-block locations (but not its name).' },
    FAT: { full: 'File Allocation Table', desc: 'A simple file system that links each file’s blocks into a chain; used on USB sticks and SD cards.' },
    exFAT: { full: 'Extended File Allocation Table', desc: 'Microsoft’s FAT successor for large removable drives, readable by Windows, macOS and Linux.' },
    NTFS: { full: 'New Technology File System', desc: 'The standard Windows file system, with journaling and ACLs.' },
    APFS: { full: 'Apple File System', desc: 'Apple’s copy-on-write file system for macOS and iOS, with snapshots and encryption.' },
    ext4: { full: 'Fourth Extended File System', desc: 'The most common Linux file system, using inodes, extents and a journal.' },
    MFT: { full: 'Master File Table', desc: 'NTFS’s table of file records, its equivalent of inodes.' },
    VFS: { full: 'Virtual File System', desc: 'The kernel layer that gives one API for every file system and joins them into one tree.' },
    POSIX: { full: 'Portable Operating System Interface', desc: 'The IEEE standard for Unix-like system calls, shell and tools.' },
    HDD: { full: 'Hard Disk Drive', desc: 'Storage that keeps data on spinning magnetic platters read by a moving head.' },
    SSD: { full: 'Solid-State Drive', desc: 'Storage built from flash memory chips, with no moving parts.' },
    NVMe: { full: 'Non-Volatile Memory Express', desc: 'A fast protocol for SSDs connected directly over PCIe.' },
    PCIe: { full: 'Peripheral Component Interconnect Express', desc: 'The high-speed internal bus for graphics cards, NVMe SSDs and other devices.' },
    SATA: { full: 'Serial ATA', desc: 'The older disk interface designed for hard drives; caps SSDs at about 550 MB/s.' },
    AHCI: { full: 'Advanced Host Controller Interface', desc: 'The command interface used by SATA drives, with a single queue of 32 commands.' },
    RPM: { full: 'Revolutions Per Minute', desc: 'How fast a hard disk’s platters spin, e.g. 7,200 RPM.' },
    IOPS: { full: 'Input/Output Operations Per Second', desc: 'How many reads or writes a storage device can do each second.' },
    FTL: { full: 'Flash Translation Layer', desc: 'SSD firmware that maps logical blocks to physical flash pages and handles wear levelling.' },
    TBW: { full: 'Terabytes Written', desc: 'An SSD endurance rating: how much data can be written over its warranty life.' },
    DWPD: { full: 'Drive Writes Per Day', desc: 'An SSD endurance rating: how many times its full capacity can be written daily during the warranty.' },
    SCAN: { full: 'Elevator disk scheduling', desc: 'A disk scheduling algorithm that sweeps the head in one direction, then back, like a lift.' },
    SSTF: { full: 'Shortest Seek Time First', desc: 'A disk scheduling algorithm that always serves the nearest request next.' },
    FCFS: { full: 'First Come, First Served', desc: 'Serve requests strictly in arrival order.' },
    RAID: { full: 'Redundant Array of Independent Disks', desc: 'Combining several disks into one for speed, redundancy or both.' },
    ZFS: { full: 'Zettabyte File System', desc: 'A copy-on-write file system and volume manager with checksums, snapshots and RAID-Z.' },
    ReFS: { full: 'Resilient File System', desc: 'Microsoft’s copy-on-write file system for servers and Storage Spaces.' },
    CoW: { full: 'Copy-on-Write', desc: 'Write changes to a new location instead of overwriting, then switch a pointer atomically.' },
    WAL: { full: 'Write-Ahead Log', desc: 'A log of intended changes written before applying them, so a crash can be recovered.' },
    RPO: { full: 'Recovery Point Objective', desc: 'The maximum amount of data, measured in time, you can afford to lose.' },
    RTO: { full: 'Recovery Time Objective', desc: 'The maximum time a system may take to be restored after a failure.' },
    UID: { full: 'User ID', desc: 'The number Linux uses to identify a user; root is 0.' },
    GID: { full: 'Group ID', desc: 'The number Linux uses to identify a group.' },
    SID: { full: 'Security Identifier', desc: 'The unique ID Windows uses for users, groups and computers.' },
    UAC: { full: 'User Account Control', desc: 'The Windows prompt that asks before a program gets administrator rights.' },
    ACE: { full: 'Access Control Entry', desc: 'One allow or deny rule inside an ACL.' },
    SIP: { full: 'System Integrity Protection', desc: 'macOS protection that stops even root from modifying core system files.' },
    PID: { full: 'Process ID', desc: 'The number the OS uses to identify a running process.' },
    CWD: { full: 'Current Working Directory', desc: 'The directory a process resolves relative paths against.' },
    UNC: { full: 'Universal Naming Convention', desc: 'Windows network paths of the form \\\\server\\share\\file.' },
    LBA: { full: 'Logical Block Addressing', desc: 'Numbering a disk’s blocks 0, 1, 2… regardless of its physical layout.' },
  },
};

export default chapter;
