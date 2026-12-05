import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: Ports & sockets (topology example) ───────────────────────── */
const portsSockets: Lesson = {
  id: 'ports-and-sockets',
  title: 'Ports & Sockets',
  minutes: 9,
  level: 'Beginner',
  summary: 'An IP address gets a message to the right computer. A port number gets it to the right program on that computer.',
  bigIdea: 'A computer is like an apartment building: the IP address is the street address, and the port number is the apartment number.',
  learn: [
    'Why a computer’s address alone isn’t enough',
    'What a port number is, and the three groups of ports',
    'What a socket is, and the five details that name a connection',
    'How one website can talk to thousands of people at once',
    'How to see which ports are open on your own computer',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 120, y: 220, label: 'Your laptop', sub: '192.168.1.20', info: 'Runs a browser, Spotify and Slack at the same time — all sharing ONE IP address.' },
      { id: 'net', kind: 'cloud', x: 330, y: 220, label: 'Internet', info: 'Routers only look at the IP address. They do not care about ports.' },
      { id: 'srv', kind: 'server', x: 560, y: 220, label: 'Server', sub: '93.184.216.34', info: 'One machine running several server programs, each listening on its own port.' },
      { id: 'web', kind: 'container', x: 720, y: 90, label: 'nginx', sub: ':443', info: 'The web server process, listening on port 443 (HTTPS).' },
      { id: 'ssh', kind: 'container', x: 720, y: 220, label: 'sshd', sub: ':22', info: 'The SSH daemon, listening on port 22.' },
      { id: 'db', kind: 'db', x: 720, y: 350, label: 'postgres', sub: ':5432', info: 'The database, listening on port 5432 (should never be exposed to the Internet!).' },
    ],
    links: [
      { from: 'pc', to: 'net' },
      { from: 'net', to: 'srv' },
      { from: 'srv', to: 'web', dashed: true },
      { from: 'srv', to: 'ssh', dashed: true },
      { from: 'srv', to: 'db', dashed: true },
    ],
  },
  steps: [
    {
      label: 'The gap',
      tag: 'problem',
      title: 'The right computer — but which program?',
      body:
        'Your message made it across the Internet to the right computer. Hooray! But that computer is busy running many programs at once: a website, a remote login program and a database. How does it know **which program** your message is for?',
      analogy: 'It’s like a letter arriving at a big apartment building. The street address got it to the right building, but the postman still needs the **apartment number**.',
      deeper:
        'Your packet has crossed the Internet and reached the server at `93.184.216.34`. Great — but that machine runs a web server, an SSH daemon and a database at the same time.\n\nThe IP address got the packet to the right **building**. Which **apartment** should it be delivered to?',
      scene: {
        active: ['srv'],
        hide: [],
        packets: [{ path: ['pc', 'net', 'srv'], label: 'IP packet', tone: 'req' }],
        notes: [{ at: 'srv', text: 'Which program\nis this for? 🤔', pos: 'bottom' }],
      },
    },
    {
      label: 'Ports',
      tag: 'concept',
      title: 'A port is a door number',
      body:
        'The **transport layer** (the part that hands messages to programs) adds a **port number** to every message. It is a number from 0 to 65,535. Each program on the server picks a port and waits there. Messages for port 443 go to the web server. Messages for port 22 go to the remote login program.',
      analogy: 'Think of each port as an apartment number. The web server lives in apartment 443, the login program in apartment 22, and the postman drops each letter at the right door.',
      deeper:
        'The transport layer (TCP or UDP) adds a **port number** — a number from 0 to 65,535 — to every segment. Each server program asks the OS to *listen* on a port.\n\nNow the OS can read the destination port and hand the data to exactly one process: `:443` goes to nginx, `:22` to sshd, `:5432` to Postgres.',
      callout: { kind: 'key', text: 'IP address = which computer. Port = which program on that computer.' },
      scene: {
        active: ['web', 'ssh', 'db'],
        hot: ['srv-web'],
        packets: [{ path: ['pc', 'net', 'srv', 'web'], label: 'dst :443', tone: 'req' }],
      },
    },
    {
      label: 'Ranges',
      tag: 'concept',
      title: 'Three groups of ports',
      body:
        'Ports come in three groups. Numbers 0 to 1023 are for famous services, like 80 and 443 for websites. Numbers 1024 to 49151 are signed up by well-known apps, like databases. Numbers from 49152 up are spare ones. Your computer borrows one of those whenever it starts talking to a server.',
      analogy: 'It’s like a building where the low floors hold famous shops everyone knows, the middle floors are rented to regular companies, and the top floors are short-stay rooms for visitors.',
      deeper:
        '- **0–1023 — well-known ports.** Reserved for standard services: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS. Binding to them usually needs admin rights.\n- **1024–49151 — registered ports.** Assigned by IANA to applications: 3306 MySQL, 5432 PostgreSQL, 6379 Redis.\n- **49152–65535 — ephemeral ports.** Picked at random by your OS for the *client* side of a connection.',
      scene: {
        active: ['srv'],
        tables: [
          {
            title: 'Common ports',
            cols: ['Port', 'Service'],
            rows: [
              ['22', 'SSH'],
              ['53', 'DNS'],
              ['80', 'HTTP'],
              ['443', 'HTTPS'],
              ['5432', 'PostgreSQL'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Client side',
      tag: 'concept',
      title: 'You get a door number too',
      body:
        'When your browser connects, your computer gives it a spare port, say 51544. Each message carries two sets of address and port: where it came **from** and where it is going **to**. The server’s reply just swaps them. That way the answer comes back to your browser, not to your music app.',
      analogy: 'It’s like writing your own apartment number in the return address. The reply comes back to your door, not your neighbour’s.',
      deeper:
        'When your browser connects, the OS picks an unused **ephemeral port** for it, say `51544`. The packet carries both: *source* `192.168.1.20:51544`, *destination* `93.184.216.34:443`.\n\nThe reply simply swaps them, so it comes back to exactly the right browser tab’s connection — not to Spotify.',
      scene: {
        active: ['pc', 'web'],
        packets: [
          { path: ['pc', 'net', 'srv', 'web'], label: ':51544 → :443', tone: 'req' },
          { path: ['web', 'srv', 'net', 'pc'], label: ':443 → :51544', tone: 'res', delay: 3.6 },
        ],
      },
    },
    {
      label: 'Socket',
      tag: 'concept',
      title: 'A socket is a program’s plug',
      body:
        'A **socket** is like a plug a program uses to send and receive network messages. Each connection is named by five details: the rules used (like TCP), your address, your port, the server’s address and the server’s port. Change any one of them and it is a different connection.',
      analogy: 'Imagine a letter that needs five details: the type of mail, your building and door, and their building and door. Together they make each conversation one of a kind.',
      deeper:
        'A **socket** is the OS object a program reads and writes to talk over the network. A TCP connection is uniquely identified by five values:\n\n- protocol (TCP)\n- source IP and source port\n- destination IP and destination port\n\nChange any one of them and it is a different connection.',
      callout: { kind: 'tip', text: 'Programmers make these plugs with a few simple commands: `socket()`, `bind()`, `listen()`, `accept()` and `connect()`. Every web app uses them under the hood.' },
      scene: {
        active: ['pc', 'web'],
        hot: ['pc-net', 'net-srv', 'srv-web'],
        tables: [
          {
            title: 'Connection 5-tuple',
            cols: ['Field', 'Value'],
            rows: [
              ['proto', 'TCP'],
              ['src ip', '192.168.1.20'],
              ['src port', '51544'],
              ['dst ip', '93.184.216.34'],
              ['dst port', '443'],
            ],
            hi: [2, 4],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Many clients',
      tag: 'example',
      title: 'Thousands of visitors, one door',
      body:
        'How can 10,000 people use port 443 on one server at the same time? Each visitor has a different address or port, so the five details never match exactly. The server keeps one port open for newcomers. For each new visitor, it makes a fresh socket. The server’s port never gets “used up”.',
      analogy: 'It’s like a famous shop with one front door. Thousands of shoppers come in through it, and each one still gets their own helper inside.',
      deeper:
        'A common confusion: “if the server only has port 443, how can 10,000 users connect?” Because the **5-tuple** differs for each user — different source IP or source port.\n\nThe listening socket stays on 443 and `accept()` creates a new connected socket for every client. Ports are not “used up” on the server side.',
      scene: {
        active: ['web'],
        tables: [
          {
            title: 'nginx connections on :443',
            cols: ['Client', 'Port'],
            rows: [
              ['192.168.1.20', '51544'],
              ['192.168.1.20', '51545'],
              ['49.36.10.7', '60211'],
              ['103.21.4.90', '50010'],
            ],
            corner: 'bl',
          },
        ],
        packets: [
          { path: ['pc', 'net', 'srv', 'web'], label: ':51544', tone: 'req' },
          { path: ['pc', 'net', 'srv', 'web'], label: ':51545', tone: 'ctrl', delay: 0.7 },
        ],
      },
    },
    {
      label: 'Closed port',
      tag: 'example',
      title: 'Knocking on a door nobody answers',
      body:
        'What if no program is waiting on that port? The computer quickly answers “nobody’s home”, and your app shows **connection refused**. But if a **firewall** (a guard that blocks some messages) quietly throws your message away, you hear nothing. You wait, and get a **timeout**. Refused means the computer is there. Timeout means something is blocking the way.',
      analogy: 'Knock on an empty apartment and a neighbour shouts “nobody lives there!” That’s refused. If a guard at the gate quietly bins your letter, you just wait and wait. That’s a timeout.',
      deeper:
        'If nothing listens on the port, the OS answers a TCP connection attempt with a **RST** (reset) — your app sees *“connection refused”*. If a firewall silently drops it instead, you see a **timeout**.\n\nThat difference is a great debugging clue: *refused* = machine reachable, nothing listening. *Timeout* = something in between is dropping packets.',
      scene: {
        dim: ['web', 'ssh'],
        active: ['db'],
        packets: [
          { path: ['pc', 'net', 'srv'], label: 'dst :8080', tone: 'req' },
          { path: ['srv', 'net', 'pc'], label: 'RST', tone: 'bad', delay: 2.4 },
        ],
        notes: [{ at: 'pc', text: 'ECONNREFUSED', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- The IP address finds the right **computer**. The port finds the right **program**.\n- Ports go from 0 to 65,535, in three groups.\n- Five details name each connection, so one port can serve lots of people.\n- **Refused** means nobody is listening. **Timeout** usually means a firewall.\n- Try it: `netstat -an` lists the ports on your computer.',
      deeper:
        '- IP delivers to a **machine**; ports deliver to a **process**.\n- Ports are 16 bits: well-known (0–1023), registered, and ephemeral (49152+).\n- A connection = **5-tuple**; that is why one server port can serve millions of clients.\n- *Refused* means nothing is listening; *timeout* usually means a firewall.\n\nTry it: run `netstat -an` (Windows) or `ss -tlnp` (Linux) to see the ports your machine is listening on.',
      scene: { active: ['pc', 'srv', 'web', 'ssh', 'db'] },
    },
  ],
  devNotes: [
    'Bind your dev server to `127.0.0.1` (localhost only) unless you *want* it reachable from the network; `0.0.0.0` means “all interfaces”.',
    '“Address already in use” means another process holds the port — find it with `netstat -ano | findstr :3000` (Windows) or `lsof -i :3000`.',
    'Never expose database ports (5432, 3306, 6379, 27017) to the Internet; keep them on a private network.',
    'High-traffic clients making many outbound connections can exhaust **ephemeral ports** — reuse connections with keep-alive or a connection pool.',
  ],
  interview: [
    {
      q: 'What is the difference between a port and a socket?',
      a: 'A **port** is just a 16-bit number in the TCP/UDP header. A **socket** is an OS endpoint (a file descriptor) that a program uses to send and receive data. A connected TCP socket is identified by the 5-tuple: protocol, source IP, source port, destination IP, destination port.',
    },
    {
      q: 'How can a web server accept 100,000 connections on a single port?',
      a: 'Each connection has a unique 5-tuple because clients differ in IP and/or ephemeral port. The listening socket on :443 just accepts them; each `accept()` returns a new socket. The real limits are memory, file descriptors and CPU — not the port number.',
    },
    {
      q: '“Connection refused” vs “connection timed out” — what does each tell you?',
      a: '**Refused**: the host is reachable and replied with a TCP RST, so nothing is listening on that port. **Timed out**: no reply at all — usually a firewall or security group dropping packets, a wrong IP, or a routing problem.',
    },
  ],
  pitfalls: [
    'Thinking the server uses a new port per client. It does not — the server port stays the same; only the client’s ephemeral port differs.',
    'Assuming a port number guarantees the protocol. Port 443 *usually* means HTTPS, but anything can listen on any port.',
    'Running a service on `0.0.0.0` in a cloud VM and assuming it is private.',
  ],
};

/* ───────────────────────── Lesson: TCP handshake (sequence example) ───────────────────────── */
const tcpHandshake: Lesson = {
  id: 'tcp-handshake',
  title: 'The TCP 3-Way Handshake',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Before sending any real data, TCP spends one quick back-and-forth making sure both sides are ready to talk.',
  bigIdea: 'The TCP handshake is like starting a phone call: “Can you hear me?” “Yes, can you hear me?” “Yes!” — and only then does the real chat begin.',
  learn: [
    'Why TCP sets up a connection before talking',
    'The three hello messages: SYN, SYN-ACK and ACK',
    'Why it takes three messages, not two',
    'How a connection says goodbye (FIN) or hangs up suddenly (RST)',
    'Why the handshake adds waiting time, and how to avoid it',
  ],
  metrics: ['RTT', 'Handshake cost', 'Data sent'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'c', label: 'Client', kind: 'laptop' },
      { id: 's', label: 'Server', kind: 'server' },
    ],
    messages: [
      { from: 'c', to: 's', label: 'SYN  seq=100', tone: 'ctrl', detail: 'I want to talk. My numbers start at 100.' },
      { from: 's', to: 'c', label: 'SYN-ACK  seq=300 ack=101', tone: 'ctrl', detail: 'Got 100. Mine start at 300.' },
      { from: 'c', to: 's', label: 'ACK  ack=301', tone: 'ctrl', detail: 'Got 300. We are connected.' },
      { from: 'c', to: 's', label: 'Connection ESTABLISHED', tone: 'ok', note: true },
      { from: 'c', to: 's', label: 'GET /  (seq=101)', tone: 'req' },
      { from: 's', to: 'c', label: '200 OK  (seq=301)', tone: 'res' },
      { from: 'c', to: 's', label: 'FIN', tone: 'ctrl', detail: 'I am done sending.' },
      { from: 's', to: 'c', label: 'ACK', tone: 'ctrl' },
      { from: 's', to: 'c', label: 'FIN', tone: 'ctrl', detail: 'I am done too.' },
      { from: 'c', to: 's', label: 'ACK', tone: 'ctrl', detail: 'Client waits in TIME_WAIT' },
    ],
  },
  steps: [
    {
      label: 'Why',
      tag: 'problem',
      title: 'The Internet makes no promises',
      body:
        '**IP** (the Internet’s delivery system) does its best, but messages can get lost, copied or mixed up. **TCP** fixes this. It numbers every piece of data and checks that each piece arrives. But first, both computers must agree where the counting starts. Agreeing on that is called the **handshake**.',
      analogy: 'It’s like making a phone call on a crackly line. Before you share big news, you make sure the other person is really there and can hear you.',
      deeper:
        'IP delivers packets *best effort*: they can be lost, duplicated, or arrive out of order. If your app just started firing data, it couldn’t tell whether the server was even alive.\n\nTCP fixes this by giving every byte a **sequence number** and acknowledging what arrives. But first, both sides must agree on *where the numbering starts*. That agreement is the handshake.',
      scene: { upTo: 0 },
    },
    {
      label: 'SYN',
      tag: 'technique',
      title: 'Step 1 — SYN: “Can we talk?”',
      body:
        'Your computer sends a tiny message called **SYN** (short for synchronise). It means “I want to talk.” It also includes a starting number, here 100. Your computer will count its data from there. No real data is sent yet. It is just a hello.',
      analogy: 'It’s like dialing and saying, “Hi, it’s me! Can you hear me? I’ll number my sentences starting at 100.”',
      deeper:
        'The client sends a segment with the **SYN** flag set and a random **initial sequence number** (ISN), here `100`. No application data yet.\n\nThe client’s socket moves to state `SYN_SENT`.',
      callout: { kind: 'tip', text: 'The starting number is random, not 0. That way an old, lost message from an earlier call can’t sneak into the new one. It also makes faking a connection harder.' },
      scene: { upTo: 1 },
      metrics: { RTT: '40 ms', 'Handshake cost': '…' },
    },
    {
      label: 'SYN-ACK',
      tag: 'technique',
      title: 'Step 2 — SYN-ACK: “Yes, and here’s my number”',
      body:
        'The server answers with **SYN-ACK**: one message doing two jobs. **ACK** (acknowledge) means “I heard you. I expect 101 next.” **SYN** means “Here is my own starting number: 300.” Now the server has said hello back.',
      analogy: 'Your friend answers, “Yes, I hear you! And I’ll number my sentences from 300.”',
      deeper:
        'The server replies with **both** flags: **ACK** `101` (“I got your byte 100, I expect 101 next”) and its own **SYN** with ISN `300`.\n\nOne message does two jobs — acknowledging the client *and* opening the server’s direction. The server is now in `SYN_RECEIVED`.',
      scene: { upTo: 2 },
    },
    {
      label: 'ACK',
      tag: 'technique',
      title: 'Step 3 — ACK: “Got yours too”',
      body:
        'Your computer replies with **ACK 301**, meaning “I heard your number too.” Now both sides know each other’s starting number. They also know messages can travel both ways. The connection is open! It cost one **round trip** (a message going there and back) before any real data.',
      analogy: 'You say, “Great, I hear you too!” Now you both know the line works in both directions, and the real chat can start.',
      deeper:
        'The client acknowledges the server’s number with **ACK** `301`. Both sides now know each other’s starting sequence number and that the path works **in both directions**.\n\nBoth sockets move to `ESTABLISHED`. Total cost: **one full round trip** before any data.',
      scene: { upTo: 4 },
      metrics: { 'Handshake cost': '1 RTT = 40 ms' },
    },
    {
      label: 'Why 3?',
      tag: 'concept',
      title: 'Why not just two messages?',
      body:
        'Each side must say its number and hear “got it” back. That is two pairs, so four messages. But the server’s “got it” and its own hello fit into one message. So four becomes three. With only two messages, the server would never know if you heard its number.',
      analogy: 'On a call, both people need to hear each other. If only you asked “Can you hear me?”, your friend would never know whether you could hear them.',
      deeper:
        'With only SYN → SYN-ACK, the server would never know whether its SYN (ISN `300`) actually reached the client. Each side must **send its own number and hear it acknowledged**.\n\nThat needs 4 messages in theory (SYN, ACK, SYN, ACK) — TCP merges the middle two into one SYN-ACK, giving 3.',
      callout: { kind: 'key', text: 'Each direction is set up on its own. The handshake is two “hello + got it” pairs, with the middle two squeezed into one message.' },
      scene: { upTo: 4, hi: [0, 1, 2] },
    },
    {
      label: 'Data',
      tag: 'example',
      title: 'Now the real conversation starts',
      body:
        'Now your computer sends its real request, like “please send me this web page.” Its data is numbered from 101. The server answers with data numbered from 301. Every piece gets a “got it” reply, and anything lost is sent again. You’ll see how in the next lesson.',
      analogy: 'The hellos are done, so you finally share your news. Your friend says “uh-huh” as you talk, and if they miss a bit, you repeat it.',
      deeper:
        'The client can finally send its HTTP request, numbered from `101`. The server responds from `301`. Every byte sent is acknowledged, and anything missing is retransmitted — you will see how in the next lesson.\n\nNote that the client may piggy-back the request right after its ACK, so data flows after exactly 1 RTT.',
      scene: { upTo: 6 },
      metrics: { 'Data sent': 'GET + 200 OK' },
    },
    {
      label: 'FIN',
      tag: 'technique',
      title: 'Saying goodbye politely',
      body:
        'To finish, each side says goodbye on its own. Your computer sends **FIN** (finish): “I’m done sending.” The server says “got it”, and can still send its last bits. Then it sends its own FIN, and you say “got it.” A **RST** (reset) is different. It ends the connection at once, usually because something went wrong.',
      analogy: 'It’s like ending a call: “I’m done, bye!” “OK, bye!” A RST is like the line suddenly going dead.',
      deeper:
        'Closing is also per direction. The client sends **FIN** (“no more data from me”), the server ACKs. The server can still send remaining data, then sends its own FIN, which the client ACKs. That is the **4-way teardown**.\n\nA **RST** instead aborts the connection immediately — used for errors, or for a port nobody listens on.',
      scene: { upTo: 10, hi: [6, 7, 8, 9] },
    },
    {
      label: 'TIME_WAIT',
      tag: 'tradeoff',
      title: 'Waiting a moment after goodbye',
      body:
        'The side that said goodbye first waits a little before fully closing, often about a minute. This catches late messages still on their way. It also lets it resend its last “got it” if that got lost. But a busy computer that opens and closes lots of connections can pile up many waiting ones.',
      analogy: 'It’s like staying on the line for a second after “bye”, just in case your friend says one more thing.',
      deeper:
        'After the final ACK, the closing side stays in `TIME_WAIT` for about **2 × MSL** (often 60 s). This catches stray, delayed packets and lets the last ACK be resent if it was lost.\n\nA busy client opening and closing many short connections can pile up thousands of TIME_WAIT sockets and run out of ephemeral ports.',
      scene: { upTo: 10, hi: [9] },
    },
    {
      label: 'Cost',
      tag: 'tradeoff',
      title: 'The handshake costs waiting time',
      body:
        'Every handshake means waiting one round trip before any data moves. A nearby server might take 40 milliseconds. One across the world might take 200, and security setup adds more. Tricks help: reuse an open connection, use newer protocols like **HTTP/3**, or use a **CDN** (copies of a website stored all around the world, closer to you).',
      analogy: 'Calling a friend overseas takes a while to connect. So once you’re through, you share all your news on one call instead of hanging up and redialing each time.',
      deeper:
        'On a 40 ms path, the handshake alone costs 40 ms; add TLS and you pay one or two more round trips before the first byte of the response. For a user in Mumbai hitting a server in Virginia (~200 ms RTT), that is very noticeable.\n\nFixes: **keep-alive / connection pooling** (reuse connections), **TCP Fast Open**, **TLS 1.3**, **HTTP/3 over QUIC** (transport + TLS in 1 RTT, or 0-RTT on resume) and **CDNs** (shorter RTT).',
      scene: { upTo: 4, hi: [0, 1, 2] },
      metrics: { RTT: '200 ms (far away)', 'Handshake cost': '200 ms before data' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **SYN → SYN-ACK → ACK**: hello, hello back, got it.\n- Three messages, because both sides must hear “got it”.\n- **FIN** says goodbye politely. **RST** hangs up suddenly.\n- The side that leaves first waits a moment (**TIME_WAIT**).\n- The handshake costs one round trip, so reuse connections.',
      deeper:
        '- **SYN → SYN-ACK → ACK** exchanges and confirms both initial sequence numbers.\n- Three messages because each direction needs open + acknowledge, and the middle two merge.\n- Closing uses **FIN** per direction; **RST** aborts.\n- The active closer sits in **TIME_WAIT**.\n- The handshake costs **1 RTT** — reuse connections to avoid paying it repeatedly.',
      scene: { upTo: 10 },
    },
  ],
  devNotes: [
    'Reuse connections: HTTP clients (`requests.Session`, `HttpClient`, Node `keepAlive` agents) and database **connection pools** exist mainly to avoid repeated handshakes.',
    'A SYN flood attacks the handshake itself by leaving half-open connections; servers defend with **SYN cookies** and backlog limits.',
    'When debugging, `tcpdump`/Wireshark show flags as `[S]`, `[S.]`, `[.]`, `[F.]`, `[R]` — learn to read them.',
    'Set sensible **connect timeouts** separately from read timeouts; a dead host otherwise hangs your app for the OS default (often 20+ s).',
  ],
  interview: [
    {
      q: 'Walk me through the TCP 3-way handshake.',
      a: 'Client sends **SYN** with its ISN x. Server replies **SYN-ACK** with its ISN y and ack = x+1. Client sends **ACK** with ack = y+1. Both are now ESTABLISHED. It synchronises sequence numbers in both directions and confirms two-way reachability, costing one RTT.',
    },
    {
      q: 'Why is the handshake three-way and not two-way?',
      a: 'Each side must have its own ISN acknowledged. With two messages the server never learns whether the client received its ISN, and an old duplicate SYN could create a bogus connection. Three is the minimum because the server’s ACK and SYN are combined.',
    },
    {
      q: 'What is TIME_WAIT and why might it cause problems?',
      a: 'The side that closes first waits ~2×MSL after the final ACK so delayed segments die out and the last ACK can be retransmitted. Services that open many short-lived outbound connections can accumulate TIME_WAIT sockets and exhaust ephemeral ports. Fix with connection reuse/pooling rather than tweaking kernel flags blindly.',
    },
    {
      q: 'What is a SYN flood and how is it mitigated?',
      a: 'An attacker sends many SYNs (often spoofed) and never completes the handshake, filling the server’s half-open queue. Mitigations: SYN cookies (encode state in the ISN so no memory is held), larger backlogs, rate limiting, and upstream DDoS protection.',
    },
  ],
  pitfalls: [
    'Believing the handshake carries your data — the classic handshake carries none (TCP Fast Open is the exception).',
    'Opening a new connection per request in a hot loop — you pay the handshake (and TLS) every time.',
    'Confusing sequence numbers with packet counts: they count **bytes**, not segments.',
  ],
};

/* ───────────────────────── Lesson: UDP (sequence) ───────────────────────── */
const udp: Lesson = {
  id: 'udp',
  title: 'UDP: Fast and Fire-and-Forget',
  minutes: 10,
  level: 'Beginner',
  summary: 'UDP adds just door numbers and a quick damage check to Internet messages, and nothing else. That makes it fast, which is why games, video calls and DNS love it.',
  bigIdea: 'UDP is like sending postcards: quick and cheap, with no “did you get it?” — a few might get lost, and that’s OK.',
  learn: [
    'The tiny 8-byte UDP label, piece by piece',
    'What “no connection” really means',
    'Why UDP doesn’t resend lost messages, and why that can be good',
    'Which apps pick UDP: DNS, calls, games, video and QUIC',
    'How apps add their own safety checks on top of UDP',
  ],
  metrics: ['Header', 'Setup cost', 'Lost data'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'd', label: 'DNS server', kind: 'dns' },
      { id: 'c', label: 'Your app', kind: 'laptop' },
      { id: 's', label: 'Game / web server', kind: 'server' },
    ],
    messages: [
      { from: 'c', to: 'd', label: 'DNS query  → :53', tone: 'req', detail: 'One datagram, about 40 bytes' },
      { from: 'd', to: 'c', label: 'DNS answer', tone: 'res', detail: 'Done in 1 RTT, no handshake' },
      { from: 'c', to: 's', label: 'No connection: each datagram stands alone', tone: 'ctrl', note: true },
      { from: 'c', to: 's', label: 'pos update #41', tone: 'data' },
      { from: 'c', to: 's', label: 'pos update #42', tone: 'data', lost: true, detail: 'Lost. Nobody resends it.' },
      { from: 'c', to: 's', label: 'pos update #43', tone: 'data', detail: 'Newer data makes #42 irrelevant' },
      { from: 's', to: 'c', label: 'state snapshot', tone: 'res' },
      { from: 'c', to: 's', label: 'App adds its own seq numbers + ACKs', tone: 'ok', note: true },
      { from: 'c', to: 's', label: 'QUIC Initial  → :443', tone: 'ctrl', detail: 'Transport + TLS 1.3 handshake together' },
      { from: 's', to: 'c', label: 'QUIC Handshake', tone: 'ctrl' },
      { from: 'c', to: 's', label: 'HTTP/3 request', tone: 'req', detail: 'Reliable streams, built on UDP' },
    ],
  },
  steps: [
    {
      label: 'Why',
      tag: 'problem',
      title: 'Sometimes TCP’s promises get in the way',
      body:
        'TCP promises every piece arrives, in order. But if one piece is lost, everything behind it has to **wait**. For downloading a file, that’s perfect. For a video call or a game, it’s bad. A bit of voice that arrives late is worse than one that never arrives. These apps just want speed.',
      analogy: 'Think of postcards versus tracked parcels. A tracked parcel gets signed for, but that takes time. Sometimes you just want to drop a quick postcard in the box.',
      deeper:
        'TCP guarantees every byte arrives, in order. That costs a handshake before data, and when a packet is lost, everything behind it **waits** until the retransmission arrives.\n\nFor a file download that is perfect. For a video call or a multiplayer game it is terrible: a voice sample that arrives 300 ms late is worse than one that never arrives. These apps want a transport that just delivers — or doesn’t.',
      scene: { upTo: 0 },
    },
    {
      label: 'Header',
      tag: 'concept',
      title: 'The whole UDP label is 8 bytes',
      body:
        'Every UDP message gets a tiny label of just 8 **bytes** (room for 8 letters). It holds four things: the port it came from, the port it’s going to, the length, and a **checksum** (a quick maths check to spot damage). TCP’s label is at least 20 bytes, because it keeps track of much more.',
      analogy: 'A postcard only needs an address, a return address and a stamp. No envelope, no tracking number, no signature.',
      deeper:
        'UDP (RFC 768, from 1980) adds just four 16-bit fields to IP:\n\n- **Source port** and **destination port**\n- **Length** of header + data\n- **Checksum** (optional in IPv4, mandatory in IPv6)\n\nCompare TCP’s 20–60 bytes with sequence numbers, ACKs, flags and windows. UDP is the thinnest possible way to get from “machine” to “program”.',
      callout: { kind: 'key', text: 'UDP = Internet delivery + door numbers + a damage check. No hello, no order, no resending, no slowing down for traffic.' },
      scene: { upTo: 1 },
      metrics: { Header: '8 bytes (TCP: 20+)' },
    },
    {
      label: 'DNS',
      tag: 'example',
      title: 'DNS: one question, one answer',
      body:
        '**DNS** turns website names into number addresses. It’s a perfect UDP job. Your computer sends one small question to port 53 and gets one small answer back. That’s just one trip there and back, with no handshake first. If the answer gets lost, your computer simply asks again after a second or two.',
      analogy: 'It’s like mailing a postcard asking “What’s Sam’s phone number?” and getting a postcard back. If no reply comes, you just send another.',
      deeper:
        'A DNS lookup is the classic UDP job: a small query to port **53**, a small answer back. Total cost: **one round trip**. Over TCP it would be one RTT of handshake plus one RTT for the query.\n\nIf the answer is lost, the client simply asks again after a timeout (often 1–2 s). DNS switches to TCP only for large responses or zone transfers.',
      scene: { upTo: 2, hi: [0, 1] },
      metrics: { 'Setup cost': '0 RTT' },
    },
    {
      label: 'Stateless',
      tag: 'concept',
      title: 'No hello, no memory',
      body:
        'With UDP there’s no setup step. The server opens one socket (a plug for network messages) and reads whatever arrives. Each message comes with the sender’s address, so the server knows where to reply. Each message also stays separate: send 3, and the other side gets exactly 3. The server doesn’t need to remember anyone.',
      analogy: 'It’s like the mailbox at a radio station. Postcards pour in from everyone, each with a return address, and the station answers each one on its own.',
      deeper:
        'There is no `connect` / `accept` dance. A server opens one socket and calls `recvfrom()`, which returns each datagram **plus the sender’s address**; it answers with `sendto()`.\n\nEach datagram is independent and keeps its boundaries: send 3 datagrams, the receiver reads exactly 3 messages (unlike TCP’s byte stream). The server keeps no per-client connection state, so one socket can serve millions of clients.',
      callout: { kind: 'tip', text: 'Try it: run `nc -u -l 9999` in one terminal and `nc -u 127.0.0.1 9999` in another. Type a line and watch it pop out on the other side.' },
      scene: { upTo: 3 },
    },
    {
      label: 'Loss',
      tag: 'concept',
      title: 'Lost is lost',
      body:
        'Here, update number 42 vanishes on the way. UDP doesn’t notice and doesn’t send it again. It also doesn’t make number 43 wait. Messages can even arrive twice or in the wrong order. The checksum throws away damaged messages, but that’s UDP’s only check. Everything else is up to the app.',
      analogy: 'If a postcard gets lost, nobody tells you. The next one still arrives, and sometimes Tuesday’s card shows up before Monday’s.',
      deeper:
        'Update #42 vanishes on the way. UDP does not notice, does not resend, and does not hold back #43 waiting for it. Datagrams can also arrive **duplicated** or **out of order**.\n\nThe checksum catches corruption — a bad datagram is silently discarded — but that is the only check UDP makes. Everything else is the application’s problem.',
      scene: { upTo: 6, hi: [4] },
      metrics: { 'Lost data': '#42 — never resent' },
    },
    {
      label: 'Use cases',
      tag: 'example',
      title: 'When late is useless',
      body:
        'UDP shines when fresh news beats complete news:\n\n- **Games**: a new position update replaces a lost one.\n- **Video calls**: a tiny lost blip of sound gets hidden.\n- **Live video**: you want now, not a perfect past.\n- **DNS and clock syncing**: tiny questions and answers.\n- **QUIC**: a newer, smarter delivery system built on UDP.',
      analogy: 'Imagine mailing a postcard every minute saying where you are on a hike. If one is lost, who cares? The next one tells everyone where you are now.',
      deeper:
        '- **Gaming**: the next position update replaces the lost one within 16–50 ms.\n- **VoIP / video calls** (RTP, WebRTC): a jitter buffer smooths timing and a lost 20 ms of audio is concealed.\n- **Live video and streaming telemetry**: freshness beats completeness.\n- **DNS, DHCP, NTP, SNMP**: tiny request/response exchanges.\n- **QUIC / HTTP/3**: a whole new transport built in userspace on top of UDP.',
      scene: { upTo: 7, hi: [5, 6] },
    },
    {
      label: 'App reliability',
      tag: 'technique',
      title: 'Adding just enough safety yourself',
      body:
        'Apps that use UDP can add only the checks they need. They can number their messages to spot gaps. They can resend only the important ones, like “player won”, but not every position. They can add timestamps. Or they can send a little extra data, so a lost piece can be rebuilt without waiting.',
      analogy: 'It’s like numbering your postcards yourself. Your friend can tell if one went missing, and you only resend the really important ones.',
      deeper:
        'Apps on UDP add only the guarantees they need, inside their own payload:\n\n- **Sequence numbers** to detect loss and reordering (RTP does this).\n- **Selective ACKs and resends** only for important messages (a game resends “player died” but not positions).\n- **Timestamps** for jitter and RTT measurement.\n- **Forward error correction**: send a little redundancy so losses can be rebuilt without waiting.',
      scene: { upTo: 8, hi: [7] },
    },
    {
      label: 'QUIC',
      tag: 'example',
      title: 'QUIC: a smarter system built on UDP',
      body:
        '**QUIC** carries **HTTP/3**, the newest way to load websites. It does everything TCP does: nothing lost, the right order, and slowing down when the network is busy. It adds built-in security and separate lanes, so one lost piece doesn’t stall the rest. It even survives your phone switching from Wi-Fi to mobile data.',
      analogy: 'It’s like building your own tracked delivery service, but shipping everything as postcards, because every post office already accepts postcards.',
      deeper:
        'QUIC (RFC 9000) carries HTTP/3. It provides everything TCP does — reliable, ordered streams, congestion control — plus built-in TLS 1.3, **independent streams** so one loss does not stall the others, and connection migration when your phone switches from Wi-Fi to LTE.\n\nWhy UDP? Middleboxes only reliably pass TCP and UDP, and TCP lives in OS kernels that are slow to change. UDP lets QUIC ship in apps and browsers.',
      callout: { kind: 'key', text: 'UDP isn’t only for apps that can lose stuff. It’s also the base people build better delivery systems on.' },
      scene: { upTo: 11, hi: [8, 9, 10] },
      metrics: { 'Setup cost': '1 RTT incl. TLS (0-RTT on resume)' },
    },
    {
      label: 'Trade-offs',
      tag: 'tradeoff',
      title: 'The price of freedom',
      body:
        'UDP’s freedom has costs. It never slows down by itself, so a careless app can flood the network. Home routers forget quiet UDP chats after about 30 seconds. Senders can fake their address, so attackers trick servers into sending huge replies at a victim. And big messages get chopped up, so keep them small.',
      analogy: 'Anyone can drop a postcard with a fake return address. A prankster could send thousands, asking for big parcels to be sent to someone else’s house.',
      deeper:
        '- **No congestion control**: blast as fast as you like and you will hurt the network and yourself. Pace your sending.\n- **NAT and firewalls** forget UDP “flows” after ~30 s of silence; long-lived sessions need keepalives.\n- **Spoofable**: with no handshake the source IP is unverified, enabling **amplification DDoS** (tiny spoofed request, huge reply) via open DNS, NTP or memcached servers.\n- Datagrams above the path MTU get fragmented — keep them ≲ 1200 bytes.',
      callout: { kind: 'warn', text: 'Never put a UDP service online that sends a big reply to a tiny question, unless you limit how often it answers.' },
      scene: { upTo: 11, hi: [0, 1] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- UDP’s label is just **8 bytes**: ports, length and a damage check.\n- No hello, no memory, and each message stays separate.\n- No order, no resending, no slowing down.\n- Great when **fresh beats complete**: games, calls, live video, DNS.\n- Apps and QUIC add the safety they need on top.',
      deeper:
        '- UDP header: **8 bytes** — ports, length, checksum.\n- **Connectionless**: no handshake, no state, message boundaries preserved.\n- No ordering, no retransmission, no congestion control.\n- Ideal when **fresh beats complete** (games, calls, live video) or exchanges are tiny (DNS).\n- Apps — and QUIC — add exactly the reliability they need on top.\n\nTry it: `dig example.com` and note the `Query time` — one UDP round trip.',
      scene: { upTo: 11 },
    },
  ],
  devNotes: [
    'In code: `socket(AF_INET, SOCK_DGRAM)`, then `sendto()` / `recvfrom()`; in Node, `dgram.createSocket(\'udp4\')`; in Python, `socket.SOCK_DGRAM`.',
    'Keep each datagram under ~1200 bytes to avoid IP fragmentation, which multiplies loss and is often blocked.',
    'Always validate the sender and size of incoming datagrams — anyone can send you one with any source address.',
    'Before inventing your own reliability layer on UDP, look at QUIC libraries (quiche, msquic, quic-go) or WebRTC data channels.',
    'Debug with `tcpdump -n udp port 53` or Wireshark’s `udp.port == 53`; `ss -ulnp` lists listening UDP sockets on Linux.',
  ],
  interview: [
    {
      q: 'What are the main differences between TCP and UDP?',
      a: 'TCP is connection-oriented, reliable and ordered: it does a handshake, numbers bytes, retransmits losses and applies flow and congestion control, presenting a byte stream. UDP is connectionless and best-effort: an 8-byte header with ports, length and checksum, no ordering or retransmission, and message boundaries are preserved. UDP has lower latency and overhead; TCP gives correctness for free.',
    },
    {
      q: 'Why does DNS use UDP?',
      a: 'Queries and answers are small and fit in one datagram, so a lookup completes in a single round trip with no handshake and no per-client connection state on the server — important for resolvers handling huge query rates. Loss is handled by simply retrying. DNS falls back to TCP for large responses and zone transfers.',
    },
    {
      q: 'If UDP is unreliable, why is HTTP/3 built on it?',
      a: 'QUIC implements reliability, ordering per stream and congestion control itself, on top of UDP. UDP is used because middleboxes pass it and it lets QUIC run in userspace, evolving without OS kernel changes. QUIC also avoids TCP’s cross-stream head-of-line blocking, combines the transport and TLS handshakes, and supports connection migration.',
    },
  ],
  pitfalls: [
    'Thinking UDP is “unreliable” in the sense of “usually loses data” — on a healthy network almost every datagram arrives; it just isn’t guaranteed.',
    'Assuming one `send()` of 64 KB arrives intact: large datagrams fragment, and losing one fragment loses the whole datagram.',
    'Forgetting UDP has no congestion control — an app that ignores loss can saturate links and get itself rate-limited.',
  ],
};

/* ───────────────────────── Lesson: TCP reliability (custom SlidingWindow) ───────────────────────── */
const tcpReliability: Lesson = {
  id: 'tcp-reliability',
  title: 'TCP Reliability & the Sliding Window',
  minutes: 14,
  level: 'Intermediate',
  summary: 'TCP numbers every piece of data, waits for “got it” notes, and keeps several pieces on the way at once, so everything arrives in order without endless waiting.',
  bigIdea: 'TCP reliability is like mailing a long story page by page: every page is numbered, your friend tells you which page they need next, and you resend any page that goes missing.',
  learn: [
    'How numbers and “got it” notes keep track of every piece',
    'Why sending one piece at a time is slow, and how a sliding window fixes it',
    'What happens when a piece is lost: timers and resending',
    'How repeated “got it” notes trigger a quick resend',
    'Why the window size limits how fast you can go',
  ],
  metrics: ['Window', 'In flight', 'Throughput'],
  visual: { type: 'custom', widget: 'SlidingWindow' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'A network that loses things',
      body:
        'After the handshake, TCP must send lots of data across a network that sometimes loses, copies or shuffles messages. The simplest plan: send one piece, wait for “got it”, then send the next. Press play with a window of **1**. Notice how much time is spent just waiting.',
      analogy: 'Imagine mailing a long story to a friend, one page at a time. You wait for their “got it” letter before mailing the next page.',
      deeper:
        'After the handshake, TCP must deliver a stream of bytes across a path that can drop, duplicate or reorder packets — about 0.1–1 % loss is normal on the Internet, much more on bad Wi-Fi.\n\nThe simplest fix: send one segment, wait for the receiver to confirm, then send the next. Press play with a window of **1** and watch how much time is spent waiting.',
      scene: { window: 1, loss: false },
      metrics: { Window: '1 segment' },
    },
    {
      label: 'Seq numbers',
      tag: 'concept',
      title: 'Every byte gets a number',
      body:
        'Each piece TCP sends is called a **segment**. It carries a **sequence number**: the position of its first **byte** (one letter or digit of data). If a segment holds 1460 bytes starting at 1001, the next one starts at 2461. The receiver uses these numbers to put pieces in order, spot gaps and throw away copies.',
      analogy: 'It’s like numbering every word of your story, not just the pages. Your friend can rebuild it perfectly even if the pages arrive jumbled.',
      deeper:
        'Every segment carries a **sequence number**: the position of its first byte in the stream, starting from the ISN agreed in the handshake. Send 1460 bytes starting at `seq=1001` and the next segment is `seq=2461`.\n\nThe receiver uses these to put segments back in order, spot gaps and discard duplicates — even if the network shuffles them.',
      callout: { kind: 'key', text: 'TCP counts bytes, not packets. The “got it” number means “I have everything up to here. Send me this byte next.”' },
      scene: { window: 1, loss: true },
    },
    {
      label: 'Cumulative ACK',
      tag: 'concept',
      title: 'One “got it” covers everything before',
      body:
        'The receiver replies with an **ACK** (a “got it” note). It holds the number of the next byte it wants. ACK 4381 means “I have every byte before 4381.” So if one note gets lost, the next one covers it. Receivers often wait a moment and send one note for every two segments, to save effort.',
      analogy: 'Your friend writes back, “I have everything up to page 5. Send page 6.” One note confirms all the earlier pages at once.',
      deeper:
        'The receiver replies with an **ACK number** = the next byte it expects. `ack=4381` confirms *every* byte before 4381 at once.\n\nThat makes ACKs robust: if one ACK is lost, the next one covers it. Receivers also often **delay** ACKs (up to ~40–200 ms, or every second segment) to send fewer of them.',
      scene: { window: 3, loss: false },
      metrics: { Window: '3 segments' },
    },
    {
      label: 'Stop-and-wait',
      tag: 'tradeoff',
      title: 'Waiting wastes time',
      body:
        'With only one segment on the way, you send a little data, then sit idle until the reply comes back. If a round trip takes 100 milliseconds, you can send about 14.6 KB a second at most. That’s slow, even on a super-fast connection! To go faster, TCP must keep **many** segments on the way at once.',
      analogy: 'Mailing one page and waiting for a reply each time would take forever. The mail truck could carry lots of pages, but you’re sending it out almost empty.',
      deeper:
        'With one segment in flight, you send 1460 bytes and then idle for a full round trip. On a 100 ms RTT path that is at most **14.6 KB/s** — no matter if the link is 1 Gbps.\n\nThe link sits empty almost all the time. To go faster, TCP must keep **many** unacknowledged segments in flight at once.',
      scene: { window: 1, loss: false },
      metrics: { Window: '1 segment', 'In flight': '1460 B', Throughput: '14.6 KB/s @ 100 ms' },
    },
    {
      label: 'Window',
      tag: 'technique',
      title: 'The sliding window',
      body:
        'TCP lets a set amount of data be on the way before any “got it” comes back. That amount is the **window**. When the oldest piece is confirmed, the window **slides** forward and a new segment goes out. A window of 4 segments is about 4 times faster than waiting each time. Try the slider in the widget!',
      analogy: 'Now you mail 4 pages at once. Every time your friend confirms one, you mail the next. The mail truck stays busy.',
      deeper:
        'The sender may have up to **one window** of unacknowledged bytes outstanding. As ACKs arrive for the left edge, the window **slides** right and new segments are sent.\n\nWith a window of 4 segments, throughput is 4× stop-and-wait; with 8, 8×. Use the slider in the widget to compare — each ACK immediately frees room for one more segment.',
      scene: { window: 4, loss: false },
      metrics: { Window: '4 segments', 'In flight': '5840 B', Throughput: '58 KB/s @ 100 ms' },
    },
    {
      label: 'Timeout',
      tag: 'technique',
      title: 'Lost? Wait, then resend',
      body:
        'Now segment 5 gets lost. The sender keeps a **timer** for the oldest piece still waiting for a “got it”. If no note arrives in time, it sends that piece again. The wait time is based on how long replies usually take. If it times out again, it waits twice as long before trying once more.',
      analogy: 'If you never hear back about page 5, you wait a while, then mail it again. If that fails too, you wait even longer before the next try.',
      deeper:
        'Now segment 5 is lost. The sender keeps a timer for the oldest unacknowledged segment. If no ACK covers it within the **RTO**, it resends.\n\nThe RTO is computed from measured RTTs: smoothed RTT + 4 × its variation, with a minimum of 1 s in the RFC (Linux uses 200 ms). Each repeated timeout **doubles** the RTO (exponential backoff).',
      callout: { kind: 'warn', text: 'A timeout is costly. The sender sat around waiting, and TCP will also slow down its sending afterwards (next lesson).' },
      scene: { window: 4, loss: true },
      metrics: { Window: '4 segments', Throughput: 'stalls on loss' },
    },
    {
      label: 'Dup ACKs',
      tag: 'technique',
      title: 'Repeated “got it” means resend now',
      body:
        'With a bigger window, segments after the lost one still arrive. Each time, the receiver repeats the same note: “Still waiting for segment 5!” After **3 repeated notes**, the sender resends segment 5 right away, without waiting for the timer. That’s **fast retransmit**. An option called **SACK** also lets the receiver say exactly which later pieces it has.',
      analogy: 'Your friend keeps writing, “Got pages 6, 7 and 8, but I still need page 5!” After three of these notes, you mail page 5 straight away.',
      deeper:
        'With a larger window, the segments *after* the lost one still arrive. Each makes the receiver repeat the same ACK: “still waiting for segment 5”. Those are **duplicate ACKs**.\n\nAfter **3 duplicate ACKs**, the sender retransmits segment 5 immediately — **fast retransmit** — without waiting for the timer. **SACK** lets the receiver also say which later blocks it holds, so only the hole is resent.',
      scene: { window: 8, loss: true },
      metrics: { Window: '8 segments' },
    },
    {
      label: 'Ordering',
      tag: 'concept',
      title: 'Putting pieces back in order',
      body:
        'Pieces that arrive early wait in the receiver’s **buffer** (a holding area). The app only gets the data once the gap is filled. So one lost piece holds back everything behind it, even pieces that already arrived. This is called **head-of-line blocking**. It is the price of getting everything in perfect order.',
      analogy: 'Your friend has pages 6 to 10 on the table, but can’t read on until page 5 shows up. The whole story is stuck on one missing page.',
      deeper:
        'Out-of-order segments wait in the **receive buffer**. The application only sees bytes once the gap is filled, then it gets a contiguous chunk.\n\nThis is TCP’s **head-of-line blocking**: one lost segment holds back everything behind it, even data that already arrived. It is the price of an in-order byte stream — and the reason QUIC uses independent streams.',
      scene: { window: 6, loss: true },
    },
    {
      label: 'BDP',
      tag: 'tradeoff',
      title: 'How big must the window be?',
      body:
        'To keep a connection busy, the window must hold everything “on the road” at once. That’s speed times round-trip time, called the **BDP** (bandwidth-delay product). A 100 Mbps link with an 80 ms round trip needs about 1 MB on the way. Old TCP windows stopped at 64 KB, far too small. A newer option lets windows grow much bigger.',
      analogy: 'A long, wide road can carry lots of mail trucks at once. If you only let a few pages travel at a time, most of the road sits empty.',
      deeper:
        'To fill a link, the window must cover everything “in the pipe”: **BDP = bandwidth × RTT**. A 100 Mbps link with 80 ms RTT holds 100 Mbit/s × 0.08 s = **1 MB** in flight.\n\nThe original 16-bit window field caps at 64 KB — only ~6.5 Mbps on that path. The **window scale** option (negotiated in the SYN) raises the limit to 1 GB, and modern OSes auto-tune buffers.',
      callout: { kind: 'key', text: 'Top speed ≈ window ÷ round-trip time. A fast link with a small window is still a slow connection.' },
      scene: { window: 8, loss: false },
      metrics: { Window: '1 MB needed', 'In flight': '100 Mbps × 80 ms', Throughput: '64 KB ÷ 80 ms ≈ 6.5 Mbps' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Every byte gets a **number**; “got it” notes name the next byte wanted.\n- A **sliding window** keeps many pieces on the way at once.\n- Lost pieces are resent after a **timer**, or sooner after **3 repeated notes**.\n- One missing piece can hold up all the rest.\n- Top speed is about window size ÷ round-trip time.',
      deeper:
        '- **Sequence numbers** count bytes; **cumulative ACKs** name the next byte expected.\n- A **sliding window** keeps many segments in flight; stop-and-wait wastes the RTT.\n- Losses are repaired by the **RTO** timer or, faster, by **3 duplicate ACKs** (fast retransmit), helped by SACK.\n- In-order delivery causes head-of-line blocking.\n- Throughput ≤ window ÷ RTT, so windows must reach the **BDP**.',
      scene: { window: 5, loss: true },
    },
  ],
  devNotes: [
    'If a transfer is slow on a high-latency link but fine locally, compute window ÷ RTT — small socket buffers (`SO_RCVBUF`/`SO_SNDBUF` set too low) are a common cause.',
    'On Linux, `ss -ti` shows per-connection `rtt`, `rto`, `cwnd` and retransmission counts; `netstat -s` shows system-wide retransmits.',
    'In Wireshark, look for “TCP Dup ACK”, “TCP Retransmission” and “TCP Fast Retransmission” labels, and use Statistics → TCP Stream Graphs.',
    'Don’t set very small application timeouts on lossy networks: a single RTO with backoff can legitimately take 1–3 s.',
  ],
  interview: [
    {
      q: 'How does TCP guarantee reliable, in-order delivery?',
      a: 'Each byte has a sequence number; the receiver returns cumulative ACKs naming the next byte expected and buffers out-of-order segments until gaps are filled. The sender keeps unacknowledged data and retransmits it when the retransmission timer expires or after three duplicate ACKs. Checksums detect corruption, and sequence numbers discard duplicates.',
    },
    {
      q: 'What is the difference between a retransmission timeout and fast retransmit?',
      a: 'A **timeout** fires when no ACK covers the oldest outstanding segment within the RTO, computed from smoothed RTT and variance; it is slow and makes congestion control reset hard. **Fast retransmit** reacts to three duplicate ACKs, which mean later segments arrived but one is missing, and resends it immediately — usually within about one RTT.',
    },
    {
      q: 'What is the bandwidth-delay product and why does it matter?',
      a: 'BDP = bandwidth × RTT: the amount of data that must be in flight to keep the link full. TCP throughput is bounded by window ÷ RTT, so if the window (limited by buffers, rwnd or cwnd) is smaller than the BDP, the link is underused. That is why long, fat paths need window scaling and large buffers.',
    },
  ],
  pitfalls: [
    'Thinking TCP acknowledges each packet individually — ACKs are cumulative byte positions, and often delayed.',
    'Believing a faster link alone speeds up a transfer; with a small window, latency is the limit.',
    'Assuming TCP never loses data: it guarantees delivery *or an error* — if the peer vanishes, retries eventually give up and the connection resets.',
  ],
};

/* ───────────────────────── Lesson: Flow & congestion control (custom CwndChart) ───────────────────────── */
const flowCongestion: Lesson = {
  id: 'flow-congestion-control',
  title: 'Flow & Congestion Control',
  minutes: 15,
  level: 'Advanced',
  summary: 'TCP keeps asking two questions: how much can the receiver take, and how much can the network take? Then it sends the smaller amount.',
  bigIdea: 'TCP is like a delivery company asking two questions: how much room is left at the warehouse, and how busy is the highway? It sends only what both can handle.',
  learn: [
    'Flow control (rwnd) versus congestion control (cwnd)',
    'How slow start quickly finds out how fast it can go',
    'Growing carefully, and the sawtooth pattern (AIMD)',
    'What TCP does after a small loss versus a long silence',
    'How newer methods like CUBIC and BBR do better',
  ],
  metrics: ['cwnd', 'ssthresh', 'Phase'],
  visual: { type: 'custom', widget: 'CwndChart' },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Two ways to send too fast',
      body:
        'A sliding window lets TCP send lots at once. But how much is too much?\n\n- Too much for the **receiver**: its storage fills up and data gets dropped.\n- Too much for the **network**: **routers** (boxes that pass messages along) get jammed and drop messages for everyone.\n\nIn 1986, the early Internet jammed so badly it nearly stopped working.',
      analogy: 'Imagine trucks delivering boxes to a warehouse. The warehouse can run out of room, or the highway can get jammed. Either way, boxes get lost.',
      deeper:
        'A sliding window lets TCP fill the pipe. But how big should the window be?\n\n- Too big for the **receiver**: its buffer overflows and data is dropped at the destination.\n- Too big for the **network**: router queues on the path fill up and drop packets for everyone.\n\nTCP solves these with two separate mechanisms. In 1986, before congestion control existed, the Internet suffered “congestion collapse” — throughput fell 1000×.',
      scene: { upTo: 0 },
      metrics: { cwnd: '1', Phase: 'start' },
    },
    {
      label: 'rwnd',
      tag: 'concept',
      title: 'The receiver says how much room it has',
      body:
        'Every “got it” note includes a **receive window** (rwnd). It says “I have room for this many more bytes.” The sender must never send more than that. If the app reads slowly, the room shrinks to zero and the sender pauses. This is **flow control**. The receiver is in charge, protecting itself.',
      analogy: 'The warehouse phones the company: “We only have room for 10 more boxes.” If it’s full, the trucks wait until there’s space again.',
      deeper:
        'Every ACK carries a **receive window** (rwnd): “I have this many bytes of free buffer.” The sender must never have more unacknowledged data than that.\n\nIf the app reads slowly, the buffer fills and rwnd shrinks to **0** — the sender pauses and periodically probes until a *window update* arrives. Flow control is **receiver-driven** and protects one endpoint.',
      callout: { kind: 'tip', text: 'If Wireshark shows “TCP ZeroWindow”, the receiving app isn’t reading fast enough. The problem is the app, not the network.' },
      scene: { upTo: 1 },
    },
    {
      label: 'cwnd',
      tag: 'concept',
      title: 'The sender guesses how busy the road is',
      body:
        'The network never says how busy it is. So the sender keeps its own guess, the **congestion window** (cwnd). It sends a bit more over time. If messages start getting lost, it takes that as a sign it went too fast. TCP sends whichever is smaller: cwnd or rwnd. This is **congestion control**.',
      analogy: 'The highway has no sign saying how busy it is. So the company slowly sends more trucks, and when trucks start getting stuck, it knows it sent too many.',
      deeper:
        'The network sends no such advertisement, so the sender keeps its own estimate: the **congestion window** (cwnd). It probes for capacity by growing cwnd and treats **packet loss** as the signal it went too far.\n\nThe amount actually sent is:\n\n`window = min(cwnd, rwnd)`\n\nCongestion control is **network-driven** and protects the shared path. The chart shows cwnd in segments, per round trip.',
      callout: { kind: 'key', text: 'rwnd = how much the receiver can take. cwnd = how much the network can take. TCP sends the smaller one.' },
      scene: { upTo: 3 },
      metrics: { cwnd: '8', Phase: 'slow start' },
    },
    {
      label: 'Slow start',
      tag: 'technique',
      title: 'Slow start: double every trip',
      body:
        'A new connection knows nothing about the road. So in **slow start**, the window **doubles** every round trip: 1, 2, 4, 8, 16, 32. The name is a joke, because doubling is fast! Modern computers actually start at 10. The doubling stops at a limit called **ssthresh** (here 32), or when something gets lost.',
      analogy: 'The company sends 1 truck, then 2, then 4, then 8. Each time they all arrive safely, it doubles the fleet.',
      deeper:
        'A new connection knows nothing about the path. In **slow start**, cwnd grows by one segment for every ACK — which **doubles** it each RTT: 1, 2, 4, 8, 16, 32.\n\n“Slow” is ironic: it is exponential. Modern stacks start at an initial window of **10 segments** (~14 KB), not 1. Growth continues until loss occurs or cwnd reaches the **slow-start threshold** (ssthresh), here 32.',
      scene: { upTo: 5 },
      metrics: { cwnd: '32', ssthresh: '32', Phase: 'slow start' },
    },
    {
      label: 'Avoidance',
      tag: 'technique',
      title: 'Grow carefully near the limit',
      body:
        'Above ssthresh, TCP stops doubling. Instead it adds a little each round trip: 32, 34, 36, all the way to 46. This careful phase is called **congestion avoidance**. The sender knows it’s near the road’s limit, so it gently tests for a bit more room. This slow climb is the “additive increase” part of **AIMD**.',
      analogy: 'Once the highway looks fairly full, the company stops doubling and adds just a truck or two at a time.',
      deeper:
        'Above ssthresh, TCP switches to **congestion avoidance**: cwnd grows **linearly**, about one segment per RTT in classic Reno (the chart uses +2 per round to keep it readable): 32 → 34 → … → 46.\n\nThis is the *additive increase* in **AIMD**. The sender is now gently probing for spare capacity, knowing it is near the limit.',
      scene: { upTo: 12 },
      metrics: { cwnd: '46', ssthresh: '32', Phase: 'congestion avoidance' },
    },
    {
      label: 'Fast recovery',
      tag: 'technique',
      title: 'Three repeat notes: cut in half',
      body:
        'At round 13, three repeated “got it” notes arrive. One piece was lost, but others got through. So the road is busy, not blocked. TCP resends the lost piece and cuts its window in **half**, from 46 to 23. It does not drop all the way to 1. Then it starts climbing slowly again.',
      analogy: 'A few trucks got stuck, but most got through. So the company sends half as many trucks and keeps going.',
      deeper:
        'At round 13, three duplicate ACKs arrive: one segment was lost, but later ones are getting through, so the network is congested, not broken.\n\nTCP fast-retransmits the hole and enters **fast recovery**: ssthresh = cwnd ÷ 2 = **23**, and cwnd drops to 23 — not to 1. Then linear growth resumes. That halving is the *multiplicative decrease*.',
      scene: { upTo: 14 },
      metrics: { cwnd: '23 → 25', ssthresh: '23', Phase: 'fast recovery' },
    },
    {
      label: 'AIMD',
      tag: 'concept',
      title: 'Up slowly, down fast',
      body:
        'Climb slowly, cut in half after a loss, climb again. The window makes a **sawtooth** shape, here from 23 back up to 39. This rule is called **AIMD**: add a little, cut a lot. When many senders share one road, it helps each get a fair share. It stops the whole Internet from jamming.',
      analogy: 'If every company adds trucks slowly and halves them at the first jam, everyone ends up sharing the highway fairly.',
      deeper:
        'Climb linearly, halve on loss, climb again: cwnd traces a **sawtooth** around the path’s capacity, here from 23 back up to 39.\n\nAIMD has a beautiful property: when several flows share a bottleneck, they converge towards an **equal share** of bandwidth. Cutting by half when congested and adding slowly is what keeps the Internet stable with billions of senders.',
      callout: { kind: 'key', text: 'Add a little at a time. Cut in half when there’s trouble.' },
      scene: { upTo: 21 },
      metrics: { cwnd: '39', ssthresh: '23', Phase: 'congestion avoidance' },
    },
    {
      label: 'Timeout',
      tag: 'tradeoff',
      title: 'A timeout means start over',
      body:
        'At round 22 there is total silence: no “got it” notes at all. TCP thinks the road is badly jammed. It sets the limit to half (about 19) and drops the window all the way to **1**. Slow start runs again: 1, 2, 4, 8, 16. At 19 it goes back to careful growth. A timeout costs far more than a quick resend.',
      analogy: 'If no trucks come back at all, the company assumes a huge traffic jam. It starts over with just one truck.',
      deeper:
        'At round 22 the RTO fires — no ACKs at all, so TCP assumes severe congestion. ssthresh = 39 ÷ 2 ≈ **19**, and cwnd collapses to **1**.\n\nSlow start runs again, 1, 2, 4, 8, 16, until it hits ssthresh at round 27 with cwnd = 19, then switches back to linear growth. A timeout costs far more throughput than a fast retransmit.',
      callout: { kind: 'warn', text: 'Lots of timeouts usually mean whole groups of messages are being lost: overloaded routers, a bad link, or a device in the middle dropping traffic.' },
      scene: { upTo: 27 },
      metrics: { cwnd: '1 → 19', ssthresh: '19', Phase: 'slow start again' },
    },
    {
      label: 'Modern',
      tag: 'example',
      title: 'Smarter drivers: CUBIC and BBR',
      body:
        'Newer methods beat the classic one:\n\n- **CUBIC** (used by Linux, Windows and macOS) races back towards its old best speed, eases off near it, then tests for more.\n- **BBR** (from Google) measures the road’s top speed and quickest trip, then sends at that pace.\n- **ECN** lets routers mark messages “I’m getting busy” instead of dropping them.',
      analogy: 'CUBIC is a driver who remembers where the last jam was. BBR is a driver who watches the traffic cameras and drives at just the right speed.',
      deeper:
        '- **CUBIC** (default on Linux, Windows and macOS): grows cwnd as a cubic function of time since the last loss — quickly back to the old maximum, cautiously around it, then probing fast. Much better on high-BDP paths.\n- **BBR** (Google): ignores loss as the main signal; it measures **bottleneck bandwidth and min RTT** and paces at that rate, keeping queues short.\n- **ECN** lets routers mark packets instead of dropping them.',
      scene: { upTo: 29 },
      metrics: { cwnd: '23', ssthresh: '19', Phase: 'congestion avoidance' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Flow control**: the receiver says how much room it has (**rwnd**).\n- **Congestion control**: the sender guesses how busy the network is (**cwnd**).\n- TCP sends the smaller of the two.\n- **Slow start** doubles; then TCP grows slowly and halves after a loss.\n- A timeout drops back to 1. CUBIC and BBR are smarter today.',
      deeper:
        '- **Flow control**: receiver advertises **rwnd**; protects the endpoint.\n- **Congestion control**: sender estimates **cwnd**; protects the network.\n- Sent window = **min(cwnd, rwnd)**.\n- **Slow start** doubles per RTT up to ssthresh, then **AIMD** grows linearly and halves on triple duplicate ACK.\n- A **timeout** resets cwnd to 1.\n- CUBIC and BBR are today’s defaults.\n\nTry it: `sysctl net.ipv4.tcp_congestion_control` on Linux.',
      scene: { upTo: 30 },
    },
  ],
  devNotes: [
    'Check and change the algorithm on Linux: `sysctl net.ipv4.tcp_available_congestion_control`, then `tcp_congestion_control=bbr` (BBR pairs well with the `fq` qdisc).',
    'Every new connection starts in slow start — reusing warm connections (keep-alive, pooling, HTTP/2) avoids re-probing on each request.',
    'Short responses fit in the initial window (~14 KB); keeping critical HTML/CSS under that size saves round trips on first load.',
    'A ZeroWindow in traces means your consumer is slow: fix the reading code or buffer size, not the network.',
    '`ss -ti` shows each connection’s `cwnd`, `ssthresh` and `rtt` live — handy when a transfer is mysteriously slow.',
  ],
  interview: [
    {
      q: 'What is the difference between flow control and congestion control?',
      a: '**Flow control** prevents the sender from overwhelming the receiver: the receiver advertises rwnd, its free buffer space, in every ACK. **Congestion control** prevents overwhelming the network: the sender maintains cwnd based on loss or delay signals. The sender limits unacknowledged data to min(cwnd, rwnd).',
    },
    {
      q: 'Explain slow start and congestion avoidance.',
      a: 'Slow start begins with a small cwnd (now 10 segments) and increases it by one segment per ACK, doubling each RTT, until loss or ssthresh. Then congestion avoidance grows cwnd by about one segment per RTT. On triple duplicate ACKs cwnd is halved (fast recovery); on a timeout cwnd goes back to 1 and slow start restarts.',
    },
    {
      q: 'How is BBR different from loss-based algorithms like Reno or CUBIC?',
      a: 'Reno and CUBIC treat packet loss as the congestion signal, so they fill buffers until something drops, causing bufferbloat. BBR builds a model of the path, estimating bottleneck bandwidth and minimum RTT, and paces sending at that rate with about one BDP in flight. It keeps queues short and performs well on lossy links, though fairness with CUBIC flows is a known concern.',
    },
  ],
  pitfalls: [
    'Thinking “slow start” is slow — it grows exponentially.',
    'Confusing rwnd and cwnd: a ZeroWindow is a receiver problem, a shrinking cwnd is a network problem.',
    'Assuming packet loss always means a broken link; on the Internet, loss is TCP’s normal congestion signal.',
  ],
};

const chapter: Chapter = {
  id: 'transport',
  num: 5,
  title: 'Transport Layer',
  blurb: 'Ports, UDP, and how TCP turns an unreliable network into a reliable byte stream.',
  lessons: [portsSockets, udp, tcpHandshake, tcpReliability, flowCongestion],
  quiz: [
    {
      q: 'Your app gets ECONNREFUSED immediately when connecting to 10.0.0.5:8080. What does that most likely mean?',
      options: [
        'A firewall is silently dropping the packets',
        'The host is reachable but nothing is listening on port 8080',
        'DNS resolution failed',
        'The network is congested',
      ],
      answer: 1,
      explain: 'A refusal means the host answered the SYN with a RST, so it is reachable but has no listener on that port. A firewall drop shows up as a timeout instead.',
    },
    {
      q: 'How many bytes is the UDP header?',
      options: ['8', '20', '40', '60'],
      answer: 0,
      explain: 'UDP has four 16-bit fields: source port, destination port, length and checksum. TCP’s header is 20 bytes minimum and up to 60 with options.',
    },
    {
      q: 'You are building a multiplayer game that sends player positions 60 times per second. Which transport fits best, and why?',
      options: [
        'TCP, because every position must arrive',
        'TCP, because it has lower latency than UDP',
        'UDP, because a newer update replaces a lost one and retransmission would only add delay',
        'UDP, because it guarantees ordering',
      ],
      answer: 2,
      explain: 'Stale positions are worthless, so waiting for retransmissions (and TCP’s head-of-line blocking) only adds lag. Important events can still be made reliable at the application level.',
    },
    {
      q: 'Why does the TCP handshake need three messages?',
      options: [
        'One for each layer of the TCP/IP model',
        'Each side must send its ISN and have it acknowledged; the server’s ACK and SYN are combined',
        'The third message carries the encryption keys',
        'To measure the bandwidth of the path',
      ],
      answer: 1,
      explain: 'Both directions need open + acknowledge (four messages), and the middle two merge into SYN-ACK, giving three.',
    },
    {
      q: 'A sender receives three duplicate ACKs for the same byte. What does TCP do?',
      options: [
        'Waits for the retransmission timeout',
        'Closes the connection with RST',
        'Doubles cwnd',
        'Retransmits the missing segment immediately (fast retransmit) and halves cwnd',
      ],
      answer: 3,
      explain: 'Duplicate ACKs mean later segments arrived but one is missing, so TCP resends it without waiting and enters fast recovery with cwnd halved.',
    },
    {
      q: 'A transfer over a 1 Gbps link with 100 ms RTT tops out around 5 Mbps. Window scaling is disabled, so the window is 64 KB. What is the cause?',
      options: [
        'The window is far smaller than the bandwidth-delay product',
        'UDP is being used instead of TCP',
        'The MTU is too large',
        'Slow start never ends',
      ],
      answer: 0,
      explain: 'Throughput ≤ window ÷ RTT = 64 KB ÷ 0.1 s ≈ 5 Mbps. Filling the link would need about 12.5 MB in flight, so the window is the bottleneck.',
    },
    {
      q: 'Which statement about rwnd and cwnd is correct?',
      options: [
        'rwnd is set by routers; cwnd by the receiver',
        'Both are advertised by the receiver in every ACK',
        'rwnd is advertised by the receiver; cwnd is the sender’s own estimate of network capacity',
        'cwnd only matters during the handshake',
      ],
      answer: 2,
      explain: 'Flow control (rwnd) is receiver-driven and congestion control (cwnd) is sender-side. The sender keeps no more than min(cwnd, rwnd) bytes in flight.',
    },
  ],
  terms: {
    MSL: { full: 'Maximum Segment Lifetime', desc: 'The longest time a TCP segment is assumed to survive in the network (often 30–60 s).' },
    RTP: { full: 'Real-time Transport Protocol', desc: 'Carries audio and video over UDP with sequence numbers and timestamps.' },
    NTP: { full: 'Network Time Protocol', desc: 'Synchronises clocks over UDP port 123.' },
    SACK: { full: 'Selective Acknowledgement', desc: 'TCP option letting a receiver report exactly which blocks arrived, so only gaps are resent.' },
    BDP: { full: 'Bandwidth-Delay Product', desc: 'Bandwidth × RTT: how much data must be in flight to keep a link full.' },
    ssthresh: { full: 'Slow-Start Threshold', desc: 'The cwnd value where TCP switches from exponential slow start to linear growth.' },
    BBR: { full: 'Bottleneck Bandwidth and Round-trip propagation time', desc: 'Google’s model-based TCP congestion control that paces at the measured bottleneck rate.' },
    CUBIC: { full: 'CUBIC congestion control', desc: 'The default TCP congestion algorithm on Linux, Windows and macOS; grows cwnd as a cubic function of time.' },
    ECN: { full: 'Explicit Congestion Notification', desc: 'Lets routers mark packets to signal congestion instead of dropping them.' },
  },
};

export default chapter;
