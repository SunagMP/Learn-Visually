import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: MAC addresses & Ethernet (topology) ───────────────────────── */
const macEthernet: Lesson = {
  id: 'mac-and-ethernet',
  title: 'MAC Addresses & Ethernet',
  minutes: 11,
  level: 'Beginner',
  summary: 'Before a message can travel the Internet, it has to cross one cable. On that cable, devices find each other by a name called a MAC address.',
  bigIdea: 'A local network is like a classroom: every kid has a name tag (MAC address), notes go in folded envelopes (frames), and a good teacher (switch) hands each note straight to the right desk.',
  learn: [
    'What a MAC address is and how to read one',
    'What is inside an Ethernet frame, the “envelope” for data',
    'Why a hub shouts to everyone but a switch does not',
    'What happens when two devices talk at once (collisions)',
    'How Wi-Fi uses the very same idea, over the air',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'a', kind: 'laptop', x: 110, y: 110, label: 'Laptop A', sub: '3c:22:fb:1a:9e:0a', info: 'Its NIC has a 48-bit MAC address. Every frame it sends carries this as the source.' },
      { id: 'b', kind: 'host', x: 110, y: 330, label: 'PC B', sub: '3c:22:fb:77:10:0b', info: 'Another device on the same LAN segment.' },
      { id: 'hub', kind: 'hub', x: 360, y: 220, label: 'Hub', info: 'A Layer 1 repeater: whatever arrives on one port is copied out of every other port.' },
      { id: 'sw', kind: 'switch', x: 360, y: 220, label: 'Switch', info: 'A Layer 2 device: it reads the destination MAC and sends the frame only out of the right port.' },
      { id: 'c', kind: 'host', x: 610, y: 110, label: 'PC C', sub: 'f0:18:98:5c:2e:0c', info: 'The destination of most frames in this lesson.' },
      { id: 'ap', kind: 'ap', x: 610, y: 330, label: 'Wi-Fi AP', info: 'Bridges wireless 802.11 frames onto the wired Ethernet.' },
      { id: 'ph', kind: 'phone', x: 740, y: 230, label: 'Phone', sub: 'random MAC', info: 'Modern phones use a randomised, locally administered MAC per Wi-Fi network for privacy.' },
    ],
    links: [
      { from: 'a', to: 'hub' },
      { from: 'b', to: 'hub' },
      { from: 'c', to: 'hub' },
      { from: 'a', to: 'sw' },
      { from: 'b', to: 'sw' },
      { from: 'c', to: 'sw' },
      { from: 'ap', to: 'sw' },
      { from: 'ph', to: 'ap', dashed: true, label: 'Wi-Fi' },
    ],
  },
  steps: [
    {
      label: 'The gap',
      tag: 'problem',
      title: 'Same room, but which desk?',
      body: 'Laptop A wants to send a message to PC C. They sit close by on the same **LAN** (a small local network, like the one in your home). A knows C’s IP address. But on the cable, the hardware needs to know exactly **which network card** should grab the message. That is the job of the **link layer**: moving a message one hop, from one card to the next.',
      analogy: 'Imagine passing a note in class. You know your friend is in this room, but the note still needs a name on the front so the right kid picks it up.',
      deeper:
        'Laptop A wants to send data to PC C, sitting a few metres away on the same LAN. IP addresses tell routers *which network* to head for, but on the local wire the hardware needs to know **which network card** should pick the bits up.\n\nThat is the job of the **link layer** (Layer 2): moving a *frame* from one NIC to the next NIC, one hop at a time.',
      scene: {
        hide: ['hub', 'ap', 'ph'],
        active: ['a', 'c'],
        packets: [{ path: ['a', 'sw', 'c'], label: 'to: ???', tone: 'req' }],
        notes: [{ at: 'a', text: 'I know C’s IP.\nWhich NIC is it?', pos: 'right' }],
      },
    },
    {
      label: 'MAC',
      tag: 'concept',
      title: 'A MAC address is a name tag',
      body: 'Every wired or Wi-Fi network card has a **MAC address**. It looks like `3c:22:fb:1a:9e:0a`: six pairs of letters and numbers. The factory sets it, and it should be different from every other card in the world. A MAC address is a **name**, not a location. It tells you *who* a device is, not *where* it is. It only matters inside your local network.',
      analogy: 'It’s like a name tag sewn into your school jacket. It says who you are, but not which classroom you are in today.',
      deeper:
        'Every Ethernet or Wi-Fi interface has a **48-bit MAC address**, written as six hex bytes: `3c:22:fb:1a:9e:0a` (Windows shows `3C-22-FB-1A-9E-0A`).\n\nIt is assigned at the factory and is meant to be unique worldwide. Unlike an IP address it says nothing about *where* the device is — it is a name, not a location. It only matters on the local segment.',
      callout: { kind: 'tip', text: 'Want to see your own? Type `ipconfig /all` on Windows, `ip link` on Linux, or `ifconfig en0` on a Mac.' },
      scene: {
        hide: ['hub', 'ap', 'ph'],
        active: ['a', 'b', 'c'],
        tables: [
          {
            title: 'MAC addresses on this LAN',
            cols: ['Device', 'MAC'],
            rows: [
              ['Laptop A', '3c:22:fb:1a:9e:0a'],
              ['PC B', '3c:22:fb:77:10:0b'],
              ['PC C', 'f0:18:98:5c:2e:0c'],
            ],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'OUI',
      tag: 'concept',
      title: 'The maker’s code, and “hey, everyone!”',
      body: 'A MAC address has two halves. The first half (3 pairs) is the **OUI**, a code for the company that made the card. A and B both start with `3c:22:fb`, so the same company built them. The second half is that card’s own serial number. One special address, `ff:ff:ff:ff:ff:ff`, is the **broadcast** address. A message sent there goes to every device on the network.',
      analogy: 'Think of a name tag that says “Made by Acme, kid number 42”. And the broadcast address is like the teacher saying “Everyone, listen up!”',
      deeper:
        '- The first 3 bytes are the **OUI**, a vendor ID assigned by the IEEE. A and B share `3c:22:fb`, so they come from the same manufacturer.\n- The last 3 bytes are the vendor’s serial number for that card.\n- `ff:ff:ff:ff:ff:ff` is the **broadcast** address: every device on the segment accepts it.\n\nA second bit in the first byte marks *locally administered* addresses — used by VMs, containers and phones that randomise their MAC.',
      scene: {
        hide: ['hub', 'ap', 'ph'],
        active: ['a'],
        packets: [
          { path: ['a', 'sw', 'b'], label: 'ff:ff:ff:ff:ff:ff', tone: 'ctrl' },
          { path: ['a', 'sw', 'c'], label: 'ff:ff:ff:ff:ff:ff', tone: 'ctrl' },
        ],
        notes: [{ at: 'a', text: '3c:22:fb = OUI\n1a:9e:0a = serial', pos: 'right' }],
      },
    },
    {
      label: 'Frame',
      tag: 'concept',
      title: 'The envelope: an Ethernet frame',
      body: 'Before your data goes on the cable, it is wrapped in a **frame** (a little envelope with labels on it). The “to” address comes first, so a switch can start deciding quickly. Then comes the “from” address. Next is a label saying what is inside, like an IPv4 packet. The data inside can be up to **1500 bytes**. That limit is called the **MTU** (the biggest piece that fits).',
      analogy: 'It’s like a folded note with “To: Sam, From: Alex” written on the outside, plus a sticker saying “homework inside”.',
      deeper:
        'Layer 2 wraps the IP packet in a **frame**. Destination MAC comes first, so a switch can start deciding before the whole frame arrives.\n\nThe **EtherType** says what is inside: `0x0800` IPv4, `0x86DD` IPv6, `0x0806` ARP. The payload is 46–1500 bytes — that 1500 is the famous Ethernet **MTU**. A frame is 64–1518 bytes, not counting the preamble.',
      scene: {
        hide: ['hub', 'ap', 'ph'],
        active: ['a', 'c'],
        packets: [{ path: ['a', 'sw', 'c'], label: 'Eth frame', tone: 'req' }],
        tables: [
          {
            title: 'Ethernet II frame',
            cols: ['Field', 'Bytes', 'Example'],
            rows: [
              ['Preamble + SFD', '8', '1010…1011'],
              ['Dst MAC', '6', 'f0:18:98:5c:2e:0c'],
              ['Src MAC', '6', '3c:22:fb:1a:9e:0a'],
              ['EtherType', '2', '0x0800 (IPv4)'],
              ['Payload', '46–1500', 'IP packet'],
              ['FCS', '4', 'CRC-32'],
            ],
            hi: [1, 2, 3],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'FCS',
      tag: 'technique',
      title: 'A check for smudged notes',
      body: 'The sender does a quick sum over the whole frame and writes the answer at the end. This is the **FCS** (a check number). The receiver does the same sum. If the answers don’t match, a bit got scrambled, maybe by a bad cable. Then the frame is quietly **thrown away**. Ethernet never sends it again. Fixing that is left to other helpers, like TCP.',
      analogy: 'Imagine writing “this note has 52 letters” at the bottom. If your friend counts 51, a word got smudged, so they bin it.',
      deeper:
        'The sender computes a **CRC-32** checksum over the frame and appends it as the **FCS**. The receiver recomputes it; if the values differ — a bit flipped because of noise or a bad cable — the frame is **silently dropped**.\n\nEthernet never retransmits. Recovering the lost data is left to higher layers, typically TCP.',
      callout: { kind: 'key', text: 'Ethernet spots mistakes but does not fix them. If a switch keeps counting lots of “CRC errors”, the cable, plug or network card is probably broken.' },
      scene: {
        hide: ['hub', 'ap', 'ph'],
        active: ['sw'],
        packets: [{ path: ['a', 'sw'], label: 'bad FCS', tone: 'bad', lost: true }],
        notes: [{ at: 'sw', text: 'CRC mismatch\n→ dropped', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Hub',
      tag: 'example',
      title: 'A hub shouts to everyone',
      body: 'Long ago, networks used **hubs** (simple boxes that join cables). A hub can’t read MAC addresses at all. So it copies every frame out to **every** device. PC B gets a frame meant for C. B checks the name, sees it isn’t its own, and ignores it. This works, but it wastes space on the cables. And anyone could secretly read other people’s messages.',
      analogy: 'It’s like a kid who takes your note and reads it out loud to the whole class. Only Sam needed it, but everyone heard.',
      deeper:
        'Early Ethernet used **hubs** (and before that, one shared coax cable). A hub is a Layer 1 repeater: it does not understand MAC addresses at all, so it copies every frame out of **every** other port.\n\nPC B receives a frame meant for C, compares the destination MAC with its own, and throws it away. It works, but it wastes bandwidth and anyone can eavesdrop.',
      scene: {
        hide: ['sw', 'ap', 'ph'],
        active: ['hub'],
        packets: [
          { path: ['a', 'hub', 'c'], label: 'for C', tone: 'req' },
          { path: ['a', 'hub', 'b'], label: 'for C', tone: 'req' },
        ],
        notes: [{ at: 'b', text: 'Not my MAC\n→ ignore', pos: 'right' }],
      },
    },
    {
      label: 'Collisions',
      tag: 'tradeoff',
      title: 'Two people talking at once',
      body: 'On a hub, only one device can talk at a time. If A and B send together, their signals crash. This is a **collision**, and both messages are ruined. Old Ethernet used a rule: listen first, notice a crash, wait a random moment, then try again. All devices on one hub share one **collision domain** (a group that can crash into each other). More devices means more crashes.',
      analogy: 'Think of a class where two kids shout at the same time and nobody understands either. Both stop, wait a moment, and try again.',
      deeper:
        'On a hub, only one device can transmit at a time. If A and B both send, their signals **collide** and both frames are garbage. Classic Ethernet handled this with **CSMA/CD**: listen before talking, detect a collision, back off a random time, retry.\n\nEvery device on the hub is in the same **collision domain**. Add more devices and collisions rise until the network crawls.',
      scene: {
        hide: ['sw', 'ap', 'ph'],
        active: ['a', 'b'],
        zones: [{ label: 'One collision domain', x: 50, y: 50, w: 620, h: 350, tone: 'bad' }],
        packets: [
          { path: ['a', 'hub'], label: 'frame 1', tone: 'req', lost: true },
          { path: ['b', 'hub'], label: 'frame 2', tone: 'data', lost: true },
        ],
        notes: [{ at: 'hub', text: 'Collision!\nBoth back off', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'Switch',
      tag: 'technique',
      title: 'A switch delivers to the right desk',
      body: 'A **switch** is a smarter box. It reads the “to” MAC address and sends the frame out of just **one** port, the right one. B never sees messages meant for C. Each cable can also send and receive at the same time. So each port gets its own lane, and collisions basically disappear. A 1 Gbps switch gives every port its own full 1 Gbps.',
      analogy: 'It’s like a teacher who takes your note, reads the name and walks it straight to Sam’s desk. Nobody else sees it.',
      deeper:
        'A **switch** reads the destination MAC and forwards the frame out of just one port. B never sees traffic for C.\n\nModern links are **full duplex**: separate wires for each direction, one device per port. Each port is its own collision domain, so collisions effectively disappear and CSMA/CD sits unused. A 1 Gbps switch gives every port its own 1 Gbps.',
      callout: { kind: 'key', text: 'A hub just repeats signals to every port. A switch reads MAC addresses and sends each frame only where it needs to go.' },
      scene: {
        hide: ['hub', 'ap', 'ph'],
        active: ['sw', 'a', 'c'],
        dim: ['b'],
        hot: ['a-sw', 'sw-c'],
        packets: [{ path: ['a', 'sw', 'c'], label: 'dst …:2e:0c', tone: 'req' }],
        notes: [{ at: 'sw', text: 'Each port = its own\ncollision domain', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'Wi-Fi',
      tag: 'example',
      title: 'Wi-Fi: the same idea, through the air',
      body: 'Wi-Fi uses the same kind of MAC addresses. The **access point** (the Wi-Fi box) passes wireless frames onto the wired network. So your phone and PC C are on one LAN. But the air is shared, a bit like a hub. So Wi-Fi devices wait for a quiet moment, then send. The receiver says “got it!” (an **ACK**) for every frame. Newer Wi-Fi shares the air even better.',
      analogy: 'Imagine talking on a busy playground. You wait for a quiet gap, say your message, and your friend gives a thumbs-up so you know it arrived.',
      deeper:
        'Wi-Fi (IEEE 802.11) uses the same 48-bit MAC addresses. The **access point** bridges wireless frames onto the wired Ethernet, so the phone and PC C are on one LAN.\n\nRadio is a shared medium, like a hub — and a sender cannot detect collisions while transmitting. Wi-Fi uses **CSMA/CA** instead: wait for a quiet channel, then expect an ACK for every frame. Wi-Fi 6/7 adds tricks (OFDMA, MU-MIMO) to share airtime better.',
      scene: {
        hide: ['hub'],
        active: ['ph', 'ap'],
        hot: ['ph-ap', 'ap-sw'],
        packets: [{ path: ['ph', 'ap', 'sw', 'c'], label: '802.11 → Eth', tone: 'req' }],
        notes: [{ at: 'ap', text: 'Air is shared:\ntake turns (CSMA/CA)', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- A **MAC address** is a name tag for a network card.\n- `ff:ff:ff:ff:ff:ff` means “everyone”.\n- A **frame** is an envelope with “to”, “from” and your data.\n- A bad check number means the frame is thrown away.\n- **Hubs** shout to everyone; **switches** deliver to one port.\n- Wi-Fi uses the same name tags, through the air.',
      deeper:
        '- A **MAC address** is a 48-bit hardware name: OUI + serial. `ff:ff:ff:ff:ff:ff` = broadcast.\n- An **Ethernet frame** = dst MAC, src MAC, EtherType, 46–1500 B payload, FCS.\n- A bad FCS means the frame is dropped, never repaired.\n- **Hubs** flood and share one collision domain; **switches** forward per port, full duplex.\n- Wi-Fi uses the same addresses over a shared radio.\n\nTry it: `getmac` (Windows) or `ip -br link` (Linux).',
      scene: { hide: ['hub'], active: ['a', 'b', 'c', 'sw', 'ap', 'ph'] },
    },
  ],
  devNotes: [
    'Never use a MAC address as a security identity or licence key: it is trivially changed and phones randomise it per network.',
    'Docker, Kubernetes and VMs generate locally administered MACs (e.g. `02:42:…` for Docker) — duplicates across hosts can cause strange connectivity bugs.',
    'An MTU of 1500 is why large writes are split into ~1460-byte TCP segments; tunnels (VPN, VXLAN) shrink the usable MTU further.',
    'In Wireshark, filter frames by MAC with `eth.addr == 3c:22:fb:1a:9e:0a` and by type with `eth.type == 0x0806`.',
  ],
  interview: [
    {
      q: 'What is the difference between a MAC address and an IP address?',
      a: 'A **MAC address** is a 48-bit Layer 2 identifier for a network interface, used only to deliver frames on the local segment. An **IP address** is a Layer 3, hierarchical, routable address that says which network a host is on. IP stays the same end to end; MAC addresses are rewritten at every router hop.',
    },
    {
      q: 'What is the difference between a hub and a switch?',
      a: 'A **hub** is a Layer 1 repeater: it copies every incoming signal out of every other port, so all devices share one collision domain and bandwidth. A **switch** is Layer 2: it learns which MAC lives on which port and forwards frames only where needed, giving each port its own full-duplex collision domain.',
    },
    {
      q: 'What happens when a frame arrives with a bad FCS?',
      a: 'The receiving NIC or switch recomputes the CRC-32, sees a mismatch and silently discards the frame. Ethernet has no retransmission, so the data is recovered only if a higher layer — usually TCP — notices the missing bytes and resends them. Counters such as CRC or input errors on the port reveal it.',
    },
  ],
  pitfalls: [
    'Thinking MAC addresses travel across the Internet. They are replaced at every router; a web server never sees your laptop’s MAC.',
    'Assuming MAC addresses are guaranteed unique and permanent — they can be spoofed, randomised, or duplicated by careless VM cloning.',
    'Believing switched Ethernet still suffers from collisions; on full-duplex links there are none.',
  ],
};

/* ───────────────────────── Lesson: How switches learn (topology + MAC table) ───────────────────────── */
const switchesMacTable: Lesson = {
  id: 'switches-mac-table',
  title: 'How Switches Learn',
  minutes: 11,
  level: 'Intermediate',
  summary: 'Nobody tells a switch which device is plugged in where. It works it out by noticing who sends messages from which port.',
  bigIdea: 'A switch is like a new teacher learning the seating chart: every time a kid passes a note, the teacher notes which desk it came from, and soon knows where everyone sits.',
  learn: [
    'How a switch learns who sits on which port',
    'Why a switch sends unknown messages to everyone',
    'The three choices: forward, filter or flood',
    'Why old entries are forgotten after a while',
    'What a broadcast domain is, and why loops are dangerous',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'a', kind: 'laptop', x: 110, y: 100, label: 'A', sub: 'aa:bb:cc:00:00:0a', info: 'Plugged into switch port 1.' },
      { id: 'b', kind: 'host', x: 110, y: 330, label: 'B', sub: 'aa:bb:cc:00:00:0b', info: 'Plugged into switch port 2.' },
      { id: 'sw', kind: 'switch', x: 400, y: 220, label: 'Switch', info: 'Keeps a MAC address table (CAM table): MAC → port, with an age timer.' },
      { id: 'c', kind: 'host', x: 400, y: 380, label: 'C', sub: 'aa:bb:cc:00:00:0c', info: 'Plugged into switch port 3.' },
      { id: 'd', kind: 'server', x: 690, y: 330, label: 'D', sub: 'aa:bb:cc:00:00:0d', info: 'Plugged into switch port 4.' },
      { id: 'r', kind: 'router', x: 690, y: 190, label: 'Router', sub: 'port 5', info: 'Routers end the broadcast domain: they do not forward Layer 2 broadcasts.' },
    ],
    links: [
      { from: 'a', to: 'sw', label: 'p1' },
      { from: 'b', to: 'sw', label: 'p2' },
      { from: 'c', to: 'sw', label: 'p3' },
      { from: 'd', to: 'sw', label: 'p4' },
      { from: 'r', to: 'sw', label: 'p5' },
    ],
  },
  steps: [
    {
      label: 'Empty',
      tag: 'problem',
      title: 'A brand-new switch knows nothing',
      body: 'You unbox a new switch, plug in four computers and turn it on. Nobody tells it that A is on port 1 or D is on port 4. Yet in a split second, it sends messages only where they belong. How? It keeps a **MAC address table** (a list of which device is on which port). The list starts empty and fills itself in.',
      analogy: 'Imagine a new teacher on the first day. They don’t know where anyone sits yet, but they have a blank seating chart ready.',
      deeper:
        'You unbox a switch, plug in four computers and power it on. Nobody tells it that A is on port 1 or D is on port 4 — yet within milliseconds it forwards frames only where they belong.\n\nThe trick is a **MAC address table** that starts empty and fills itself in from the traffic it sees.',
      scene: {
        hide: ['r'],
        active: ['sw'],
        tables: [{ title: 'MAC address table', cols: ['MAC', 'Port', 'Age'], rows: [['(empty)', '', '']] }],
      },
    },
    {
      label: 'Learn',
      tag: 'technique',
      title: 'Learn from the “from” address',
      body: 'A sends a message to C. It arrives on **port 1**. The switch reads the **source MAC** (the “from” name, ending `…:0a`). Then it writes down: “A lives on port 1.” That is the whole trick! The switch never asks anyone. It just watches where each sender’s messages come in.',
      analogy: 'It’s like the teacher seeing a note come from the desk by the window, signed “Alex”. They jot down: “Alex sits by the window.”',
      deeper:
        'A sends a frame to C. When it arrives on **port 1**, the switch looks at the **source MAC** (`…:0a`) and writes down: “A lives on port 1.”\n\nThis is the whole learning algorithm. The switch never asks anyone; it simply notes where each sender appears.',
      callout: { kind: 'key', text: 'A switch learns from the “from” address. It decides where to send using the “to” address.' },
      scene: {
        hide: ['r'],
        active: ['a', 'sw'],
        packets: [{ path: ['a', 'sw'], label: 'src …:0a → dst …:0c', tone: 'req' }],
        tables: [{ title: 'MAC address table', cols: ['MAC', 'Port', 'Age'], rows: [['…:0a (A)', 'p1', '0 s']], hi: [0] }],
      },
    },
    {
      label: 'Flood',
      tag: 'technique',
      title: 'Don’t know? Send it to everyone',
      body: 'Next, the switch checks the “to” address, `…:0c`. C isn’t on the list yet. So the switch does the only safe thing. It **floods** the message: it sends a copy out of every port except the one it came in on. B and D see it isn’t for them and ignore it. C keeps it.',
      analogy: 'Think of the teacher holding a note for “Sam” on day one. They don’t know Sam’s desk, so they hold it up and ask the whole class.',
      deeper:
        'Now the switch checks the **destination** `…:0c`. It is not in the table yet, so the switch does the only safe thing: **flood** the frame out of every port except the one it came in on.\n\nB and D receive it, see the destination MAC is not theirs and discard it. C accepts it. This is called *unknown unicast flooding*.',
      scene: {
        hide: ['r'],
        active: ['sw'],
        packets: [
          { path: ['sw', 'b'], label: 'flood', tone: 'ctrl' },
          { path: ['sw', 'c'], label: 'flood', tone: 'req' },
          { path: ['sw', 'd'], label: 'flood', tone: 'ctrl' },
        ],
        notes: [{ at: 'd', text: 'Not mine → drop', pos: 'bottom' }],
        tables: [{ title: 'MAC address table', cols: ['MAC', 'Port', 'Age'], rows: [['…:0a (A)', 'p1', '1 s']] }],
      },
    },
    {
      label: 'Reply',
      tag: 'technique',
      title: 'The answer teaches the switch',
      body: 'C answers A. That reply comes in on **port 3**. So the switch learns: “C lives on port 3.” It already knows A is on port 1, so the reply goes **only** to port 1. After just one back-and-forth, the switch knows both friends. It won’t need to flood between them again.',
      analogy: 'When Sam passes a note back, the teacher sees where it came from and writes “Sam: back row” on the chart.',
      deeper:
        'C answers A. The frame arrives on **port 3**, so the switch learns “C lives on port 3.”\n\nThe destination, A, is already known, so this frame goes **only** out of port 1. After a single exchange, the switch knows both ends of the conversation and will never flood between them again.',
      scene: {
        hide: ['r'],
        active: ['c', 'a'],
        hot: ['c-sw', 'sw-a'],
        packets: [{ path: ['c', 'sw', 'a'], label: 'src …:0c → dst …:0a', tone: 'res' }],
        tables: [
          {
            title: 'MAC address table',
            cols: ['MAC', 'Port', 'Age'],
            rows: [
              ['…:0a (A)', 'p1', '1 s'],
              ['…:0c (C)', 'p3', '0 s'],
            ],
            hi: [1],
          },
        ],
      },
    },
    {
      label: 'Forward',
      tag: 'concept',
      title: 'Forward, filter, or flood',
      body: 'For every message, the switch picks one of three moves:\n\n- **Forward**: it knows the port, so it sends it only there.\n- **Filter**: the receiver is on the same port it came from, so it drops it.\n- **Flood**: it doesn’t know, or the message is for everyone, so it sends it to all.\n\nThis happens super fast, in millionths of a second.',
      analogy: 'It’s like the teacher with a note: walk it to the right desk, ignore it if the kid is right there, or ask the whole class.',
      deeper:
        'For every frame, the switch makes one of three decisions:\n\n- **Forward**: destination known on another port → send it out of that port only.\n- **Filter**: destination known on the *same* port it arrived on → drop it.\n- **Flood**: destination unknown, broadcast or (usually) multicast → send out of all other ports.\n\nThe lookup happens in hardware at line rate, typically in a few microseconds.',
      scene: {
        hide: ['r'],
        active: ['a', 'c', 'sw'],
        dim: ['b', 'd'],
        packets: [{ path: ['a', 'sw', 'c'], label: 'forward → p3', tone: 'req' }],
        tables: [
          {
            title: 'MAC address table',
            cols: ['MAC', 'Port', 'Age'],
            rows: [
              ['…:0a (A)', 'p1', '0 s'],
              ['…:0c (C)', 'p3', '2 s'],
            ],
          },
        ],
      },
    },
    {
      label: 'Full table',
      tag: 'example',
      title: 'After a minute of chatter',
      body: 'B and D chat too. Soon every active device is on the list. Big office switches can remember tens of thousands of devices. They use special fast memory called **CAM**, which finds an answer in one step. On some switches you can see the list yourself, with a command like `show mac address-table`.',
      analogy: 'By lunchtime, the teacher’s seating chart is full. Any note can go straight to the right desk.',
      deeper:
        'B and D talk too, and soon every active device is in the table. Enterprise switches hold tens of thousands of entries in **CAM** (content-addressable memory) for instant lookup.\n\nOn a managed switch you can see it with `show mac address-table` (Cisco) or `bridge fdb show` on a Linux bridge.',
      callout: { kind: 'tip', text: 'Need to know which port a server is on? Look up its MAC address in the switch’s list instead of following cables around.' },
      scene: {
        hide: ['r'],
        active: ['b', 'd'],
        packets: [
          { path: ['b', 'sw', 'd'], label: 'B → D', tone: 'req' },
          { path: ['d', 'sw', 'b'], label: 'D → B', tone: 'res', delay: 2.4 },
        ],
        tables: [
          {
            title: 'MAC address table',
            cols: ['MAC', 'Port', 'Age'],
            rows: [
              ['…:0a (A)', 'p1', '40 s'],
              ['…:0b (B)', 'p2', '0 s'],
              ['…:0c (C)', 'p3', '38 s'],
              ['…:0d (D)', 'p4', '0 s'],
            ],
            hi: [1, 3],
          },
        ],
      },
    },
    {
      label: 'Aging',
      tag: 'concept',
      title: 'Forgetting old entries',
      body: 'Each line on the list has a timer. The timer resets whenever that device sends something. If a device stays quiet for **300 seconds** (5 minutes), the switch rubs it out. This keeps the list fresh. If D is unplugged and moved to another port, the old line disappears. The switch learns D’s new spot the next time D speaks.',
      analogy: 'Think of the teacher erasing a name if that kid hasn’t passed a note all morning. Maybe they changed seats, so better to learn it again.',
      deeper:
        'Each entry has a timer, reset whenever that MAC sends a frame. If a MAC stays silent for the **aging time** — **300 seconds** by default on most switches — the entry is removed.\n\nThis keeps the table fresh: if D is unplugged and moved to another port, the stale entry disappears and the switch re-learns D’s new location the first time it speaks.',
      scene: {
        hide: ['r'],
        dim: ['d'],
        active: ['sw'],
        notes: [{ at: 'd', text: 'Silent for 300 s\n→ entry removed', tone: 'bad', pos: 'bottom' }],
        tables: [
          {
            title: 'MAC address table',
            cols: ['MAC', 'Port', 'Age'],
            rows: [
              ['…:0a (A)', 'p1', '12 s'],
              ['…:0b (B)', 'p2', '5 s'],
              ['…:0c (C)', 'p3', '20 s'],
              ['…:0d (D)', 'p4', 'expired'],
            ],
            hi: [3],
          },
        ],
      },
    },
    {
      label: 'Broadcast',
      tag: 'concept',
      title: 'Who hears a shout?',
      body: 'A message to `ff:ff:ff:ff:ff:ff` (“everyone”) is always flooded. All the devices that can hear it form one **broadcast domain** (the group that hears every shout). Linking more switches makes the group bigger. Only a **router** (a box that connects different networks) or a VLAN stops it. Shouts are useful, but with thousands of devices they become constant noise.',
      analogy: 'It’s like a shout in one classroom. Everyone in the room hears it, but the closed door to the next class (a router) keeps it in.',
      deeper:
        'A frame to `ff:ff:ff:ff:ff:ff` is always flooded — that is the point of a broadcast. Every device it can reach forms one **broadcast domain**. Connected switches extend it; only a **router** (or a VLAN, next lessons) ends it.\n\nBroadcasts are essential (ARP, DHCP), but with thousands of hosts in one domain they become constant background noise every machine must process.',
      callout: { kind: 'key', text: 'Switches split up collisions. Routers split up broadcasts.' },
      scene: {
        active: ['a', 'r'],
        zones: [{ label: 'One broadcast domain', x: 50, y: 50, w: 700, h: 360, tone: 'ctrl' }],
        packets: [
          { path: ['a', 'sw', 'b'], label: 'broadcast', tone: 'ctrl' },
          { path: ['a', 'sw', 'c'], label: 'broadcast', tone: 'ctrl' },
          { path: ['a', 'sw', 'd'], label: 'broadcast', tone: 'ctrl' },
          { path: ['a', 'sw', 'r'], label: 'broadcast', tone: 'ctrl' },
        ],
        notes: [{ at: 'r', text: 'Stops here: routers\ndon’t forward broadcasts', pos: 'top' }],
      },
    },
    {
      label: 'Loops',
      tag: 'tradeoff',
      title: 'What can go wrong',
      body: '- **Loops**: connect two switches with two cables and a shout can go round and round forever. Copies pile up until the network freezes. A helper called **STP** turns off the extra cable to stop this.\n- **Flooding attacks**: a bad actor fills the list with fake names. Then the switch acts like a hub and shouts everything. Limiting names per port stops it.',
      analogy: 'Imagine two classrooms with two doors between them. A shout echoes back and forth, louder each time, until nobody can think.',
      deeper:
        '- **Loops**: wire two switches together twice and a broadcast circles forever, multiplying each lap. Ethernet frames have no TTL, so a *broadcast storm* can take down a network in seconds. **STP** (Spanning Tree) blocks redundant links to prevent this.\n- **MAC flooding**: an attacker sends frames from thousands of fake MACs, fills the table, and the switch floods everything like a hub. **Port security** limits MACs per port.',
      callout: { kind: 'warn', text: 'Never plug both ends of one cable into the same switch “just to see” on a work network. It can knock everyone offline.' },
      scene: {
        active: ['sw'],
        hot: ['a-sw', 'b-sw', 'c-sw', 'd-sw'],
        packets: [
          { path: ['b', 'sw', 'd'], label: 'storm', tone: 'bad' },
          { path: ['c', 'sw', 'a'], label: 'storm', tone: 'bad', delay: 0.5 },
          { path: ['d', 'sw', 'b'], label: 'storm', tone: 'bad', delay: 1 },
        ],
        notes: [{ at: 'sw', text: 'No TTL at Layer 2:\nloops never die', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- A switch **learns** each device’s port from the “from” address.\n- It **forwards** to known ports, **filters** same-port messages and **floods** unknown ones.\n- Old entries are forgotten after about 5 minutes.\n- Everyone on a switch hears the same shouts; routers stop them.\n- Loops cause shout storms; STP prevents them.',
      deeper:
        '- A switch **learns** source MAC → port from every frame it receives.\n- It **forwards** known destinations, **filters** same-port frames and **floods** unknown, broadcast and most multicast.\n- Entries **age out** (300 s by default) so moved devices are re-learned.\n- All ports of a switch form one **broadcast domain**; routers end it.\n- Loops cause broadcast storms; STP prevents them.',
      scene: {
        active: ['sw'],
        tables: [
          {
            title: 'MAC address table',
            cols: ['MAC', 'Port', 'Age'],
            rows: [
              ['…:0a (A)', 'p1', '3 s'],
              ['…:0b (B)', 'p2', '9 s'],
              ['…:0c (C)', 'p3', '1 s'],
              ['…:0d (D)', 'p4', '0 s'],
            ],
          },
        ],
      },
    },
  ],
  devNotes: [
    'Inspect a Linux bridge (also used by Docker and KVM) with `bridge fdb show` and `ip -d link show type bridge`.',
    'Virtual switches in hypervisors and container hosts learn MACs exactly like hardware switches — a duplicate MAC on two VMs makes traffic flap between them.',
    'After a failover that moves an IP to a new machine, peers may keep sending to the old port until the switch re-learns; gratuitous ARP (next lesson) speeds this up.',
    'If a packet capture on your machine shows traffic for other hosts, the switch is flooding — usually unknown unicast or a full MAC table.',
  ],
  interview: [
    {
      q: 'How does a switch build its MAC address table?',
      a: 'It learns passively: for every frame received, it records the source MAC against the ingress port and resets that entry’s age timer. To forward, it looks up the destination MAC. Known destinations go out of one port; unknown unicast, broadcast and most multicast are flooded out of all other ports. Idle entries age out after about 300 seconds.',
    },
    {
      q: 'What is the difference between a collision domain and a broadcast domain?',
      a: 'A **collision domain** is the set of devices whose transmissions can collide — every switch port is its own. A **broadcast domain** is the set of devices that receive a Layer 2 broadcast — all ports of a switch, and of connected switches, in the same VLAN. Switches split collision domains; routers and VLANs split broadcast domains.',
    },
    {
      q: 'Why is a loop in a switched network so dangerous, and how is it prevented?',
      a: 'Ethernet frames have no TTL, so a broadcast caught in a loop is copied by every switch on every lap, multiplying until links and CPUs saturate — a broadcast storm. MAC tables also flap. Spanning Tree Protocol (or RSTP) detects redundant paths and blocks ports to build a loop-free tree, unblocking them if the active link fails.',
    },
  ],
  pitfalls: [
    'Thinking switches learn from the destination address. They learn only from the source; destinations are looked up.',
    'Believing a switch never floods. Unknown unicast, broadcast and multicast are all flooded.',
    'Assuming a switch isolates broadcasts. It does not — every port in the same VLAN receives them.',
  ],
};

/* ───────────────────────── Lesson: ARP (topology) ───────────────────────── */
const arp: Lesson = {
  id: 'arp',
  title: 'ARP: From IP to MAC',
  minutes: 12,
  level: 'Intermediate',
  summary: 'You know the IP address you want to reach, but the cable needs a MAC address. ARP is the tiny helper that finds one from the other.',
  bigIdea: 'ARP is like standing up in class and asking, “Who is Sam? Please wave!”, so you know which desk to hand your note to.',
  learn: [
    'Why your computer needs ARP to send anything nearby',
    'The “who has?” shout and the “that’s me” answer',
    'How the ARP memory works, and how to look at it with `arp -a`',
    'Why messages for far-away places go to the gateway',
    'How ARP can be tricked, and how networks protect against it',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 110, y: 250, label: 'Your laptop', sub: '192.168.1.20', info: 'MAC 3c:22:fb:1a:9e:20. Subnet 192.168.1.0/24, gateway 192.168.1.1.' },
      { id: 'sw', kind: 'switch', x: 330, y: 250, label: 'Switch', info: 'Floods the ARP broadcast, forwards the unicast reply.' },
      { id: 'srv', kind: 'server', x: 560, y: 110, label: 'File server', sub: '192.168.1.50', info: 'MAC 00:1b:21:3a:4f:50.' },
      { id: 'gw', kind: 'router', x: 560, y: 250, label: 'Gateway', sub: '192.168.1.1', info: 'MAC 00:0c:29:aa:bb:01. Your exit to every other network.' },
      { id: 'net', kind: 'cloud', x: 720, y: 250, label: 'Internet', sub: '8.8.8.8', info: 'Off-subnet destinations — you never ARP for these.' },
      { id: 'c', kind: 'host', x: 560, y: 380, label: 'PC C', sub: '192.168.1.30', info: 'MAC f0:18:98:5c:2e:30.' },
      { id: 'x', kind: 'attacker', x: 330, y: 380, label: 'Attacker', sub: '192.168.1.66', info: 'MAC de:ad:be:ef:00:66. A compromised machine on the same LAN.' },
    ],
    links: [
      { from: 'pc', to: 'sw' },
      { from: 'sw', to: 'srv' },
      { from: 'sw', to: 'gw' },
      { from: 'gw', to: 'net' },
      { from: 'sw', to: 'c' },
      { from: 'sw', to: 'x' },
    ],
  },
  steps: [
    {
      label: 'The gap',
      tag: 'problem',
      title: 'I know the IP. What is the MAC?',
      body: 'You want to open a file on the file server at `192.168.1.50`. Your laptop knows that IP address. But to send anything on the cable, it needs an **Ethernet frame**, and a frame needs a **MAC address** (the name tag of a network card). The IP address doesn’t tell you the MAC. So your laptop has to ask.',
      analogy: 'Imagine you know a kid called Sam is in your class, but you don’t know which face is Sam. You can’t hand over your note yet.',
      deeper:
        'You open `\\\\192.168.1.50` to reach the file server. Your laptop builds an IP packet easily, but to put it on the wire it must wrap it in an **Ethernet frame** — and a frame needs a **destination MAC**.\n\nNothing in the IP address tells you the MAC. Your laptop has to ask.',
      scene: {
        hide: ['x'],
        active: ['pc', 'srv'],
        notes: [{ at: 'pc', text: 'IP .50 ✓\nMAC ???', pos: 'top' }],
      },
    },
    {
      label: 'Request',
      tag: 'technique',
      title: 'The question: “Who has .50?”',
      body: 'Your laptop sends an **ARP request** to everyone on the network. It says: “Who has 192.168.1.50? Please tell 192.168.1.20.” It also includes its own MAC address. The switch copies this shout to every port. Every device hears it, but only one is meant to answer.',
      analogy: 'It’s like standing up and asking the whole class, “Who is Sam? Please tell Alex!”',
      deeper:
        'The laptop broadcasts an **ARP request** (EtherType `0x0806`) to `ff:ff:ff:ff:ff:ff`: *“Who has 192.168.1.50? Tell 192.168.1.20.”* It includes its own IP and MAC.\n\nThe switch floods the broadcast to every port, so every host on the LAN receives it. All but one ignore it.',
      scene: {
        hide: ['x'],
        active: ['pc'],
        packets: [
          { path: ['pc', 'sw', 'srv'], label: 'Who has .50?', tone: 'ctrl' },
          { path: ['pc', 'sw', 'gw'], label: 'Who has .50?', tone: 'ctrl' },
          { path: ['pc', 'sw', 'c'], label: 'Who has .50?', tone: 'ctrl' },
        ],
      },
    },
    {
      label: 'Reply',
      tag: 'technique',
      title: 'The answer: “That’s me!”',
      body: 'The file server sees its own IP and answers with an **ARP reply**. It sends it straight back to your laptop only, because it already learned your MAC from the question. Bonus: the server remembers your laptop’s details too, so it won’t need to ask later. Now your laptop can send the real data.',
      analogy: 'Sam waves and walks over to say “That’s me!”. Sam also now knows who Alex is, so the reply note is easy.',
      deeper:
        'The file server recognises its own IP and sends an **ARP reply** straight back — a **unicast** frame, because it already learned the laptop’s MAC from the request.\n\nBonus: the server also caches the laptop’s IP→MAC pair, so it will not need to ARP when it responds. Now the laptop can send its real traffic.',
      scene: {
        hide: ['x'],
        active: ['srv', 'pc'],
        hot: ['srv-sw', 'sw-pc'],
        packets: [
          { path: ['srv', 'sw', 'pc'], label: '.50 is at …:4f:50', tone: 'res' },
          { path: ['pc', 'sw', 'srv'], label: 'SMB data', tone: 'req', delay: 2.6 },
        ],
      },
    },
    {
      label: 'Cache',
      tag: 'concept',
      title: 'Remembering the answer',
      body: 'Your laptop saves the answer in its **ARP cache** (a short memory list of IP and MAC pairs). Every next message to `.50` uses that list. No more shouting! The entries are forgotten after a few seconds or minutes, then learned again. You can see the list by typing `arp -a` on Windows or Mac, or `ip neigh` on Linux.',
      analogy: 'Think of writing “Sam = kid with the red backpack” in your notebook, so you don’t have to ask again today.',
      deeper:
        'The answer is stored in the **ARP cache** (the *neighbour table*). Every following packet to `.50` uses it directly — no broadcast.\n\nEntries are **dynamic** and expire after seconds to minutes depending on the OS, then are re-learned. View it with `arp -a` (Windows, macOS) or `ip neigh` (Linux).',
      callout: { kind: 'tip', text: 'If the list shows `INCOMPLETE` or `FAILED` for an address, your laptop asked but nobody answered. The device may be off, in another network, or you typed the wrong IP.' },
      scene: {
        hide: ['x'],
        active: ['pc'],
        tables: [
          {
            title: 'arp -a  (Interface 192.168.1.20)',
            cols: ['Internet address', 'Physical address', 'Type'],
            rows: [
              ['192.168.1.50', '00-1b-21-3a-4f-50', 'dynamic'],
              ['192.168.1.255', 'ff-ff-ff-ff-ff-ff', 'static'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Off-subnet',
      tag: 'technique',
      title: 'Going far away? Ask for the gateway',
      body: 'Now you `ping 8.8.8.8`, a computer far away on the Internet. Your laptop checks: is it on my local network? **No.** Shouting “Who has 8.8.8.8?” would be pointless. So instead, your laptop asks for its **default gateway** (the router that leads out of your network). It puts the router’s MAC on the envelope, while the IP still says `8.8.8.8`.',
      analogy: 'It’s like a note for a kid at another school. You don’t shout for them in your class. You hand it to the school office to send on.',
      deeper:
        'Now you `ping 8.8.8.8`. The laptop compares it with its subnet (`192.168.1.0/24`): **not local**. ARP for 8.8.8.8 would be pointless — it is not on this wire.\n\nInstead the laptop ARPs for its **default gateway**, `192.168.1.1`, then sends the frame to the **router’s MAC** while the IP header still says `8.8.8.8`.',
      callout: { kind: 'key', text: 'Your ARP list only holds nearby devices. Every Internet address uses the same entry: your router’s MAC.' },
      scene: {
        hide: ['x'],
        active: ['pc', 'gw'],
        packets: [
          { path: ['pc', 'sw', 'gw'], label: 'Who has .1?', tone: 'ctrl' },
          { path: ['gw', 'sw', 'pc'], label: '.1 is at …:bb:01', tone: 'res', delay: 2.4 },
          { path: ['pc', 'sw', 'gw', 'net'], label: 'ping 8.8.8.8', tone: 'req', delay: 4.8 },
        ],
        tables: [
          {
            title: 'arp -a',
            cols: ['Internet address', 'Physical address', 'Type'],
            rows: [
              ['192.168.1.1', '00-0c-29-aa-bb-01', 'dynamic'],
              ['192.168.1.50', '00-1b-21-3a-4f-50', 'dynamic'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Per hop',
      tag: 'concept',
      title: 'New envelope at every stop',
      body: 'When the router gets your frame, it opens the envelope and reads the IP address inside. Then it puts the packet in a **brand-new envelope** for the next link. This one has the router’s own MAC as “from” and the next stop’s MAC as “to”. So the IP address stays `8.8.8.8` the whole way. The MAC addresses change at every router.',
      analogy: 'Think of a letter in a fresh envelope at each post office. The final address on the letter never changes, but each envelope says “from this office, to the next office”.',
      deeper:
        'The router strips your frame, looks at the IP destination, and builds a **brand-new frame** for the next link with its own MAC as source and the next hop’s MAC as destination — found with ARP on *that* link.\n\nSo the destination **IP** is `8.8.8.8` the whole way, while the **MAC** addresses are rewritten at every router.',
      scene: {
        hide: ['x'],
        active: ['gw'],
        hot: ['pc-sw', 'sw-gw', 'gw-net'],
        packets: [{ path: ['pc', 'sw', 'gw', 'net'], label: 'dst IP 8.8.8.8', tone: 'req' }],
        notes: [{ at: 'gw', text: 'New frame:\nnew src/dst MAC', tone: 'ok', pos: 'bottom' }],
        tables: [
          {
            title: 'Same packet, two links',
            cols: ['Link', 'Dst MAC', 'Dst IP'],
            rows: [
              ['laptop → gw', '00:0c:29:aa:bb:01', '8.8.8.8'],
              ['gw → ISP', 'ISP router MAC', '8.8.8.8'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Gratuitous',
      tag: 'technique',
      title: 'Announcing yourself',
      body: 'A **gratuitous ARP** is an answer nobody asked for. A device shouts its own IP and MAC to everyone. Why?\n\n- To check that no one else is using the same IP. If someone answers, there’s a clash.\n- To tell everyone “this IP is mine now”, when a backup computer takes over from a broken one.',
      analogy: 'It’s like a new kid standing up and saying, “Hi, I’m Sam now, and I sit here!”, so everyone updates their notes.',
      deeper:
        'A **gratuitous ARP** is an ARP nobody asked for: a host broadcasts its own IP→MAC mapping. It is used to:\n\n- detect duplicate IPs when an interface comes up (if someone answers, there is a conflict);\n- update everyone’s cache and the switches’ tables after a **failover**, when a virtual IP moves to a standby machine (VRRP, keepalived, cloud floating IPs).',
      scene: {
        hide: ['x'],
        active: ['c'],
        packets: [
          { path: ['c', 'sw', 'pc'], label: '.30 is at …:2e:30', tone: 'ctrl' },
          { path: ['c', 'sw', 'srv'], label: '.30 is at …:2e:30', tone: 'ctrl' },
          { path: ['c', 'sw', 'gw'], label: '.30 is at …:2e:30', tone: 'ctrl' },
        ],
        notes: [{ at: 'c', text: 'Unsolicited:\n“this IP is mine now”', pos: 'right' }],
      },
    },
    {
      label: 'Spoofing',
      tag: 'tradeoff',
      title: 'ARP believes anyone',
      body: 'ARP has no way to check who is telling the truth. A sneaky computer can keep shouting: “I am the router!” Your laptop believes it and updates its list. Now your messages for the router go to the attacker first. This is **ARP spoofing**. Networks fight it with smart switches that check ARP answers. The best protection is **encryption** (scrambling your data with HTTPS), so stolen messages can’t be read.',
      analogy: 'Imagine a prankster yelling “I’m the school office!” so kids hand them their notes. If notes are written in secret code, the prankster learns nothing.',
      deeper:
        'ARP has **no authentication**: hosts accept replies they never requested. An attacker on the LAN can keep sending *“192.168.1.1 is at de:ad:be:ef:00:66”*. Your cache is **poisoned**, and traffic meant for the gateway flows through the attacker — a classic man-in-the-middle.\n\nDefences: **Dynamic ARP Inspection** and DHCP snooping on switches, 802.1X port authentication, separate VLANs, and above all **end-to-end TLS** so intercepted traffic is useless.',
      callout: { kind: 'warn', text: 'Only try ARP spoofing on networks you own or have permission to test. On public Wi-Fi, assume it can happen and use HTTPS or a VPN.' },
      scene: {
        active: ['x'],
        packets: [
          { path: ['x', 'sw', 'pc'], label: '.1 is at …:00:66', tone: 'bad' },
          { path: ['pc', 'sw', 'x'], label: 'to gateway?', tone: 'bad', delay: 2.4 },
        ],
        tables: [
          {
            title: 'arp -a  (poisoned)',
            cols: ['Internet address', 'Physical address', 'Type'],
            rows: [
              ['192.168.1.1', 'de-ad-be-ef-00-66', 'dynamic'],
              ['192.168.1.50', '00-1b-21-3a-4f-50', 'dynamic'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'IPv6',
      tag: 'concept',
      title: 'IPv6 asks more quietly',
      body: 'The newer **IPv6** doesn’t use ARP, and it has no shout-to-everyone. Instead, it uses **NDP** (Neighbor Discovery). It sends the question to a small group of devices picked from the address it is looking for. The owner answers, just like ARP. Same job, much less noise. On Linux you can see the list with `ip -6 neigh`.',
      analogy: 'Instead of shouting to the whole class, it’s like asking only the table where Sam might sit. Fewer kids get disturbed.',
      deeper:
        'IPv6 has no ARP and no broadcast at all. Instead, **NDP** (Neighbor Discovery Protocol, part of ICMPv6) sends a *Neighbor Solicitation* to a special **multicast** group derived from the target address, and the owner answers with a *Neighbor Advertisement*.\n\nSame job, less noise: only hosts in that multicast group even look at the request. `ip -6 neigh` shows the IPv6 neighbour cache.',
      scene: {
        hide: ['x'],
        active: ['pc', 'srv'],
        packets: [
          { path: ['pc', 'sw', 'srv'], label: 'Neighbor Solicitation', tone: 'ctrl' },
          { path: ['srv', 'sw', 'pc'], label: 'Neighbor Advert.', tone: 'res', delay: 2.4 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- ARP finds a nearby device’s MAC from its IP.\n- The question goes to **everyone**; the answer goes to **one**.\n- Both sides remember the answer for a while.\n- Far-away messages go to the **router’s MAC**.\n- MAC addresses change at each router; the IP stays the same.\n- ARP trusts anyone, so use encryption like HTTPS.',
      deeper:
        '- ARP maps an IPv4 address to a MAC on the **local** network.\n- Request = **broadcast**, reply = **unicast**; both sides cache the result.\n- Off-subnet traffic is framed to the **gateway’s MAC**; MACs change per hop, IPs do not.\n- **Gratuitous ARP** announces ownership (duplicate detection, failover).\n- ARP is unauthenticated — spoofing is stopped by DAI, segmentation and TLS.\n\nTry it: `arp -a`, then `ping` a new local IP and run `arp -a` again.',
      scene: { active: ['pc', 'sw', 'srv', 'gw', 'c'], dim: ['x'] },
    },
  ],
  devNotes: [
    'If an app can reach the Internet but not a host on the same subnet (or vice versa), check `ip neigh` / `arp -a` — a missing or `FAILED` entry points at Layer 2.',
    'Moving an IP between servers (manual failover, keepalived) should send a gratuitous ARP; otherwise clients keep the old MAC until their cache expires.',
    'In cloud VPCs, ARP is answered by the hypervisor, not real broadcasts — which is why tricks like floating IPs require the provider’s API instead.',
    'Wrong subnet masks cause ARP weirdness: a host that thinks a remote IP is local will ARP for it and never get a reply.',
  ],
  interview: [
    {
      q: 'Explain how ARP works.',
      a: 'When a host needs the MAC for an on-link IPv4 address and it is not in the cache, it broadcasts an ARP request: “who has IP X? tell IP Y at MAC M”. The owner of X replies with a unicast ARP reply containing its MAC. Both sides cache the mapping for a while, and subsequent frames go directly without another request.',
    },
    {
      q: 'You ping 8.8.8.8 from your laptop. Which MAC address is in the destination field of the frame?',
      a: 'The default gateway’s MAC. The host sees 8.8.8.8 is outside its subnet, so it ARPs for the gateway IP and frames the packet to the router’s MAC, while the IP header keeps 8.8.8.8 as destination. Each router along the path re-frames the packet with new MAC addresses for its next link.',
    },
    {
      q: 'What is ARP spoofing and how do you defend against it?',
      a: 'An attacker on the LAN sends forged ARP replies mapping a victim IP — usually the gateway — to its own MAC, poisoning caches so traffic flows through it (MITM). Defences include Dynamic ARP Inspection with DHCP snooping, 802.1X, static entries for critical hosts, network segmentation, and end-to-end encryption such as TLS so intercepted data is unreadable.',
    },
  ],
  pitfalls: [
    'Thinking your laptop ARPs for remote IPs like 8.8.8.8. It only ARPs for local neighbours — for everything else, the gateway.',
    'Assuming ARP replies are trustworthy. Any host on the segment can lie.',
    'Forgetting IPv6 does not use ARP at all — it uses NDP over ICMPv6, so “block ICMP” rules can break IPv6.',
  ],
};

/* ───────────────────────── Lesson: VLANs (topology + zones) ───────────────────────── */
const ZONES_VLAN = [
  { label: 'VLAN 10', x: 40, y: 60, w: 120, h: 135, tone: 'req' as const },
  { label: 'VLAN 10', x: 640, y: 60, w: 120, h: 135, tone: 'req' as const },
  { label: 'VLAN 20', x: 40, y: 292, w: 120, h: 128, tone: 'data' as const },
  { label: 'VLAN 20', x: 640, y: 292, w: 120, h: 128, tone: 'data' as const },
];

const vlans: Lesson = {
  id: 'vlans',
  title: 'VLANs: Many Networks, One Switch',
  minutes: 12,
  level: 'Intermediate',
  summary: 'VLANs split one set of switches into several separate networks. A router is needed to connect them again.',
  bigIdea: 'VLANs are like putting walls inside one big school hall to make separate classrooms: kids only hear their own class, and notes between classes go through the school office.',
  learn: [
    'Why one big network gets noisy and risky',
    'How VLANs keep groups apart',
    'Access ports vs trunk ports',
    'What the small VLAN tag on a frame says',
    'How messages travel between VLANs',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'a1', kind: 'laptop', x: 100, y: 120, label: 'Sales 1', sub: '10.10.0.11', info: 'Access port in VLAN 10 (Sales), subnet 10.10.0.0/24.' },
      { id: 'b1', kind: 'host', x: 100, y: 350, label: 'Eng 1', sub: '10.20.0.11', info: 'Access port in VLAN 20 (Engineering), subnet 10.20.0.0/24.' },
      { id: 'sw1', kind: 'switch', x: 260, y: 230, label: 'Switch 1', info: 'Ports 1–2 access, port 24 trunk to Switch 2, port 23 trunk to the router.' },
      { id: 'r', kind: 'router', x: 400, y: 80, label: 'Router', sub: '.1 in each VLAN', info: 'Router-on-a-stick: one physical link, one sub-interface (and gateway IP) per VLAN.' },
      { id: 'sw2', kind: 'switch', x: 540, y: 230, label: 'Switch 2', info: 'Same VLANs, extended over the trunk.' },
      { id: 'a2', kind: 'laptop', x: 700, y: 120, label: 'Sales 2', sub: '10.10.0.12', info: 'Access port in VLAN 10 — in the same broadcast domain as Sales 1, despite being on another switch.' },
      { id: 'b2', kind: 'host', x: 700, y: 350, label: 'Eng 2', sub: '10.20.0.12', info: 'Access port in VLAN 20.' },
    ],
    links: [
      { from: 'a1', to: 'sw1', label: 'access 10' },
      { from: 'b1', to: 'sw1', label: 'access 20' },
      { from: 'sw1', to: 'sw2', label: 'trunk 10,20' },
      { from: 'r', to: 'sw1', label: 'trunk', dashed: true },
      { from: 'sw2', to: 'a2', label: 'access 10' },
      { from: 'sw2', to: 'b2', label: 'access 20' },
    ],
  },
  steps: [
    {
      label: 'Flat LAN',
      tag: 'problem',
      title: 'One big LAN: everyone hears everything',
      body: 'The Sales team and the Engineering team share the same switches. Without VLANs, it’s all one **broadcast domain** (one group where everyone hears every shout). Every shout from Sales reaches every Engineering computer. Any computer can talk to any other. With hundreds of computers, that’s noisy, risky, and one problem can affect everybody.',
      analogy: 'Imagine the whole school in one giant hall. Every announcement for one class is heard by all, and anyone can walk up to anyone’s desk.',
      deeper:
        'Sales and Engineering share the same switches. Without VLANs it is all one **broadcast domain**: every ARP and DHCP broadcast from Sales reaches every Engineering machine, and any host can talk to any other at Layer 2.\n\nWith hundreds of hosts that is noise, a security problem (the guest Wi-Fi can see the finance server) and one big failure domain.',
      scene: {
        hide: ['r'],
        active: ['a1'],
        packets: [
          { path: ['a1', 'sw1', 'b1'], label: 'broadcast', tone: 'ctrl' },
          { path: ['a1', 'sw1', 'sw2', 'a2'], label: 'broadcast', tone: 'ctrl' },
          { path: ['a1', 'sw1', 'sw2', 'b2'], label: 'broadcast', tone: 'ctrl' },
        ],
        notes: [{ at: 'b1', text: 'Why am I getting\nSales broadcasts?', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'VLANs',
      tag: 'concept',
      title: 'A VLAN is a pretend switch inside the switch',
      body: 'A **VLAN** (virtual LAN) puts switch ports into numbered groups. Ports in VLAN 10 and ports in VLAN 20 act like they are on **two separate switches**, even though it’s the same box. Each VLAN is its own shout group. Usually each VLAN also gets its own range of IP addresses, like `10.10.0.x` for Sales and `10.20.0.x` for Engineering.',
      analogy: 'It’s like putting movable walls in the big hall. Now there’s a Sales classroom and an Engineering classroom, in the same building.',
      deeper:
        'A **VLAN** (Virtual LAN) assigns switch ports to a numbered group. Ports in VLAN 10 and ports in VLAN 20 behave as if they were on **two separate switches** — even though it is the same hardware.\n\nEach VLAN is its own broadcast domain, and by convention its own IP subnet: here `10.10.0.0/24` for Sales and `10.20.0.0/24` for Engineering.',
      callout: { kind: 'key', text: 'One VLAN = one shout group = (usually) one IP address range.' },
      scene: {
        hide: ['r'],
        active: ['sw1', 'sw2'],
        zones: ZONES_VLAN,
      },
    },
    {
      label: 'Isolation',
      tag: 'concept',
      title: 'Shouts stay in their own room',
      body: 'Now Sales 1 shouts again. The switch sends it **only to VLAN 10 ports**. That includes Sales 2 on the other switch. Engineering never hears it. The switch keeps a separate seating chart for each VLAN, so nothing leaks across. Smaller groups mean less noise. And if something goes wrong, fewer people are affected.',
      analogy: 'Think of an announcement inside the Sales classroom. The walls keep it in, so Engineering keeps working in peace.',
      deeper:
        'Now Sales 1 sends the same broadcast. The switch floods it **only to ports in VLAN 10** — including across to Sales 2 on the other switch — and Engineering never sees it.\n\nMAC tables are kept per VLAN too, so even unknown-unicast flooding cannot leak across. Smaller broadcast domains mean less noise and a smaller blast radius when something misbehaves.',
      scene: {
        hide: ['r'],
        active: ['a1', 'a2'],
        dim: ['b1', 'b2'],
        zones: ZONES_VLAN,
        packets: [{ path: ['a1', 'sw1', 'sw2', 'a2'], label: 'broadcast (10)', tone: 'req' }],
      },
    },
    {
      label: 'Access',
      tag: 'technique',
      title: 'Access ports: one room, no badges',
      body: 'Ports that connect to normal devices, like laptops, are **access ports**. Each one belongs to exactly one VLAN. The frames on that cable are ordinary, with no extra label. The laptop has no idea VLANs even exist! The switch remembers which VLAN each port is in. An admin sets it with a few commands, like `switchport access vlan 10`.',
      analogy: 'It’s like each desk being inside one classroom. The kid at the desk doesn’t need a badge. The room itself tells you which class they are in.',
      deeper:
        'Ports facing end devices are **access ports**. Each belongs to exactly one VLAN, and frames on that cable are ordinary, **untagged** Ethernet — the laptop has no idea VLANs exist.\n\nOn a Cisco-style switch:\n\n`interface Gi1/0/1`\n`switchport mode access`\n`switchport access vlan 10`',
      scene: {
        hide: ['r'],
        active: ['a1', 'b1'],
        hot: ['a1-sw1', 'b1-sw1'],
        zones: ZONES_VLAN,
        notes: [
          { at: 'a1', text: 'Plain frames;\nswitch adds VLAN 10', pos: 'right' },
          { at: 'b1', text: 'Plain frames;\nswitch adds VLAN 20', pos: 'right' },
        ],
      },
    },
    {
      label: 'Trunk',
      tag: 'technique',
      title: 'Trunk ports: many rooms, one cable',
      body: 'Between switches, you don’t want one cable for every VLAN. A **trunk port** carries messages for many VLANs on a single cable. Each frame gets a small **tag** saying which VLAN it belongs to. Switch 2 reads the tag, removes it, and delivers the frame only to ports in that VLAN. Trunks also connect switches to routers and servers.',
      analogy: 'Think of a shared hallway between buildings. Kids from different classes walk through it, but each wears a colored badge so they end up in the right room.',
      deeper:
        'Between switches you do not want one cable per VLAN. A **trunk port** carries traffic for many VLANs over a single link, and marks each frame with a **tag** saying which VLAN it belongs to.\n\nSwitch 2 reads the tag, strips it, and delivers the frame only to access ports in that VLAN. Trunks also connect switches to routers, hypervisors and firewalls.',
      scene: {
        hide: ['r'],
        active: ['sw1', 'sw2'],
        hot: ['sw1-sw2'],
        zones: ZONES_VLAN,
        packets: [
          { path: ['a1', 'sw1', 'sw2', 'a2'], label: 'tag 10', tone: 'req' },
          { path: ['b1', 'sw1', 'sw2', 'b2'], label: 'tag 20', tone: 'data', delay: 0.8 },
        ],
      },
    },
    {
      label: '802.1Q',
      tag: 'concept',
      title: 'What’s on the badge?',
      body: 'The tag follows a rule called **802.1Q**. It adds just **4 bytes** to the frame, right after the “from” address. Inside is the **VLAN ID**, a number from 1 to 4094. There are also a few **priority** bits, so things like phone calls can go first. One VLAN on a trunk can travel without a tag. That one is called the **native** VLAN.',
      analogy: 'It’s like a badge that says “Room 20” and has a little star if the kid is in a hurry.',
      deeper:
        'The IEEE **802.1Q** standard inserts **4 bytes** between the source MAC and the EtherType. The **VLAN ID** is 12 bits, so IDs run 1–4094 (0 and 4095 are reserved). The **priority** bits carry QoS class, e.g. voice.\n\nOne VLAN on a trunk can be **native** (sent untagged). The maximum frame grows to 1522 bytes.',
      callout: { kind: 'tip', text: 'Linux can use tags too. `ip link add link eth0 name eth0.20 type vlan id 20` makes a connection that speaks VLAN 20.' },
      scene: {
        hide: ['r', 'a2'],
        active: ['sw1', 'sw2'],
        hot: ['sw1-sw2'],
        packets: [{ path: ['b1', 'sw1', 'sw2', 'b2'], label: 'tag 20', tone: 'data' }],
        tables: [
          {
            title: '802.1Q tag (4 bytes)',
            cols: ['Field', 'Bits', 'Value'],
            rows: [
              ['TPID', '16', '0x8100'],
              ['Priority (PCP)', '3', '0–7'],
              ['DEI', '1', 'drop eligible'],
              ['VLAN ID', '12', '20'],
            ],
            hi: [3],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Blocked',
      tag: 'example',
      title: 'Sales can’t reach Engineering (yet)',
      body: 'Sales 1 tries to reach Eng 1 at `10.20.0.11`. That address is in a different range, so Sales 1 would hand it to its router. But there is no router yet! And the switch will never pass VLAN 10 frames to a VLAN 20 port. This is exactly the separation you wanted. Now you need a controlled way to let *some* messages through.',
      analogy: 'Imagine a Sales kid trying to pass a note through the wall. There’s no door, so the note goes nowhere.',
      deeper:
        'Sales 1 tries to reach Eng 1 at `10.20.0.11`. It is in a different subnet, so Sales 1 would send it to its gateway — but there is no router yet. Even a forced frame would not cross: the switch never forwards VLAN 10 traffic out of a VLAN 20 port.\n\nThis is the isolation you wanted. Now you need a controlled way to let *some* traffic through.',
      scene: {
        hide: ['r'],
        active: ['a1', 'b1'],
        zones: ZONES_VLAN,
        packets: [{ path: ['a1', 'sw1', 'b1'], label: 'to 10.20.0.11', tone: 'bad', lost: true }],
        notes: [{ at: 'sw1', text: 'VLAN 10 ≠ VLAN 20\n→ not forwarded', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Routing',
      tag: 'technique',
      title: 'Connecting the rooms with a router',
      body: 'To join VLANs, you need a **router** (a box that connects different networks). One trunk cable carries both VLANs to the router. The router has a gateway address in each one, like `10.10.0.1` and `10.20.0.1`. A frame goes up tagged 10, the router passes it on, and it comes back tagged 20. Rules on the router decide what may cross.',
      analogy: 'It’s like the school office. Notes from one classroom go to the office, which checks the rules and then delivers them to the other class.',
      deeper:
        'To join VLANs you need a **router** — Layer 3. In *router-on-a-stick*, one trunk carries both VLANs to the router, which has a sub-interface and gateway IP in each (`10.10.0.1`, `10.20.0.1`).\n\nThe frame goes up tagged 10, is routed, and comes back tagged 20. In real networks a **Layer 3 switch** does the same in hardware using SVIs. Either way, firewall rules or ACLs decide what may cross.',
      callout: { kind: 'key', text: 'VLANs keep groups apart. Routers or firewalls join them back up, with rules in between.' },
      scene: {
        active: ['r', 'a1', 'b1'],
        hot: ['r-sw1'],
        zones: ZONES_VLAN,
        packets: [
          { path: ['a1', 'sw1', 'r'], label: 'tag 10', tone: 'req' },
          { path: ['r', 'sw1', 'b1'], label: 'tag 20', tone: 'data', delay: 2.4 },
        ],
      },
    },
    {
      label: 'Limits',
      tag: 'tradeoff',
      title: 'Limits and tricks',
      body: '- **Only 4094 VLANs**: big cloud companies have millions of customers. So they use **VXLAN**, which allows about 16 million separate networks.\n- **VLAN hopping**: a badly set-up port can let messages sneak into another VLAN. Admins lock each port to one VLAN and switch off automatic trunks.',
      analogy: 'Think of a school that runs out of room numbers, so it adds a building code too. And a door left unlocked lets kids wander into the wrong class.',
      deeper:
        '- **4094 VLANs** is not enough for a cloud provider with millions of tenants. Data centres tunnel Layer 2 over IP with **VXLAN** (24-bit ID ≈ 16 million segments); your cloud VPC subnets are built on overlays like this.\n- **VLAN hopping**: a misconfigured port that auto-negotiates a trunk, or double tagging via the native VLAN, can leak traffic. Hard-code access ports, disable auto-trunking, and use an unused native VLAN.',
      callout: { kind: 'warn', text: 'A VLAN keeps groups apart, but it isn’t a guard. Important areas still need rules on the router.' },
      scene: {
        active: ['sw1', 'sw2', 'r'],
        hot: ['sw1-sw2', 'r-sw1'],
        zones: ZONES_VLAN,
        notes: [{ at: 'sw2', text: '12-bit ID → 4094\nVXLAN: 16 M', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- A **VLAN** splits switches into separate groups that don’t hear each other.\n- **Access ports** belong to one VLAN, with no tags.\n- **Trunk ports** carry many VLANs, each frame wearing a small tag.\n- To cross VLANs you need a **router**, ideally with rules.\n- Cloud networks use VXLAN for millions of groups.',
      deeper:
        '- A **VLAN** splits switches into isolated broadcast domains, usually one subnet each.\n- **Access ports**: one VLAN, untagged, for end devices.\n- **Trunk ports**: many VLANs, each frame carries a 4-byte **802.1Q** tag with a 12-bit VLAN ID.\n- Crossing VLANs requires **routing** (router-on-a-stick or a Layer 3 switch), ideally with ACLs.\n- Cloud and data centres scale the idea with VXLAN overlays.',
      scene: { active: ['a1', 'b1', 'a2', 'b2', 'sw1', 'sw2', 'r'], zones: ZONES_VLAN },
    },
  ],
  devNotes: [
    'A host that gets a DHCP address from the “wrong” subnet is usually plugged into a port in the wrong VLAN — ask for the port’s VLAN before debugging your app.',
    'Hypervisors and Kubernetes nodes often receive trunks; the VM or pod network maps each VLAN to a bridge or sub-interface such as `eth0.20`.',
    'If two services on different VLANs cannot talk, check the router/firewall ACLs between subnets — not the switch.',
    'Tagging adds 4 bytes; most gear handles 1522-byte frames, but overlays (VXLAN adds ~50 bytes) may force a lower MTU or jumbo frames.',
  ],
  interview: [
    {
      q: 'What is a VLAN and why would you use one?',
      a: 'A VLAN logically partitions a switched network into separate Layer 2 broadcast domains, regardless of physical location. It reduces broadcast traffic, limits the blast radius of faults, and improves security by isolating groups (users, servers, guests, VoIP). Each VLAN normally maps to its own IP subnet, and traffic between VLANs must go through a router or firewall.',
    },
    {
      q: 'What is the difference between an access port and a trunk port?',
      a: 'An **access port** belongs to a single VLAN and sends untagged frames, used for end hosts. A **trunk port** carries multiple VLANs over one link, adding an 802.1Q tag with the VLAN ID to each frame (except the native VLAN), used between switches or to routers, firewalls and hypervisors.',
    },
    {
      q: 'How do two hosts in different VLANs communicate?',
      a: 'Through Layer 3 routing. Each VLAN has a gateway IP on a router sub-interface (router-on-a-stick) or a Layer 3 switch virtual interface. A host sends traffic to its gateway, the router routes it into the other VLAN’s subnet and re-frames it with the new VLAN tag. ACLs or a firewall at this point control what is allowed.',
    },
  ],
  pitfalls: [
    'Thinking VLANs are a security boundary on their own — without ACLs, the router happily connects them.',
    'Forgetting the native VLAN is untagged on a trunk; a mismatch between switches silently merges two VLANs.',
    'Putting two different IP subnets in the same VLAN (or one subnet across two VLANs) and wondering why ARP fails.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'link',
  num: 3,
  title: 'Link Layer',
  blurb: 'How frames cross a single link: MAC addresses, Ethernet, switches, ARP and VLANs.',
  lessons: [macEthernet, switchesMacTable, arp, vlans],
  quiz: [
    {
      q: 'Which part of a MAC address identifies the manufacturer of the network card?',
      options: ['The last 3 bytes', 'The first 3 bytes (OUI)', 'The EtherType field', 'The FCS'],
      answer: 1,
      explain: 'The first 24 bits are the Organizationally Unique Identifier, assigned to vendors by the IEEE. The last 3 bytes are the vendor’s own serial number.',
    },
    {
      q: 'A frame arrives at a switch with a destination MAC that is not in its MAC table. What does the switch do?',
      options: [
        'Drops the frame',
        'Sends an ARP request for it',
        'Floods it out of every port except the one it arrived on',
        'Forwards it to the default gateway',
      ],
      answer: 2,
      explain: 'Unknown unicast is flooded. When the destination replies, the switch learns its port from the source MAC and forwards directly from then on.',
    },
    {
      q: 'Your laptop (192.168.1.20/24) pings 8.8.8.8. What is the destination MAC in the outgoing Ethernet frame?',
      options: ['The MAC of 8.8.8.8', 'ff:ff:ff:ff:ff:ff', 'The laptop’s own MAC', 'The default gateway’s MAC'],
      answer: 3,
      explain: '8.8.8.8 is off-subnet, so the frame is addressed to the gateway’s MAC (learned via ARP) while the IP header keeps 8.8.8.8 as destination.',
    },
    {
      q: 'A switch port shows a steadily rising count of CRC/FCS errors. What is the most likely cause?',
      options: [
        'A faulty cable, connector or NIC',
        'An ARP spoofing attack',
        'The MAC table is full',
        'A VLAN mismatch on the trunk',
      ],
      answer: 0,
      explain: 'FCS errors mean bits were corrupted on the wire, so the frames were discarded. That points at physical problems such as cabling, connectors, duplex mismatch or a failing NIC.',
    },
    {
      q: 'What separates broadcast domains?',
      options: ['Hubs', 'Switch ports in the same VLAN', 'Routers and VLANs', 'Wi-Fi access points'],
      answer: 2,
      explain: 'Switches split collision domains but forward broadcasts within a VLAN. Only routers (Layer 3) and VLAN boundaries stop Layer 2 broadcasts.',
    },
    {
      q: 'Users report their traffic is going through an unknown machine on the LAN, and `arp -a` shows the gateway IP mapped to an unfamiliar MAC. What is happening?',
      options: ['A broadcast storm', 'ARP spoofing / cache poisoning', 'MAC table aging', 'A gratuitous ARP during normal failover'],
      answer: 1,
      explain: 'Forged ARP replies have poisoned the cache so the gateway IP points at the attacker’s MAC. Defences include Dynamic ARP Inspection, segmentation and end-to-end TLS.',
    },
    {
      q: 'How many bits are used for the VLAN ID in an 802.1Q tag, and what is the resulting usable range?',
      options: ['8 bits, 1–254', '12 bits, 1–4094', '16 bits, 1–65534', '24 bits, about 16 million'],
      answer: 1,
      explain: 'The VLAN ID is 12 bits; 0 and 4095 are reserved, leaving 1–4094. The 24-bit, ~16 million figure is VXLAN’s segment ID.',
    },
  ],
  terms: {
    OUI: { full: 'Organizationally Unique Identifier', desc: 'The first 3 bytes of a MAC address, identifying the vendor.' },
    IEEE: { full: 'Institute of Electrical and Electronics Engineers', desc: 'Standards body behind Ethernet (802.3), Wi-Fi (802.11) and VLAN tagging (802.1Q).' },
    SFD: { full: 'Start Frame Delimiter', desc: 'The byte after the Ethernet preamble that marks where the frame begins.' },
    OFDMA: { full: 'Orthogonal Frequency-Division Multiple Access', desc: 'Wi-Fi 6 technique that splits a channel so several clients can transmit at once.' },
    'MU-MIMO': { full: 'Multi-User Multiple-Input Multiple-Output', desc: 'Using multiple antennas to talk to several Wi-Fi clients simultaneously.' },
    CAM: { full: 'Content-Addressable Memory', desc: 'Fast hardware memory switches use to look up MAC addresses in one step.' },
    STP: { full: 'Spanning Tree Protocol', desc: 'Blocks redundant switch links to prevent Layer 2 loops and broadcast storms.' },
    RSTP: { full: 'Rapid Spanning Tree Protocol', desc: 'A faster-converging version of STP (802.1w).' },
    NDP: { full: 'Neighbor Discovery Protocol', desc: 'IPv6’s replacement for ARP, built on ICMPv6 multicast messages.' },
    ICMPv6: { full: 'ICMP for IPv6', desc: 'IPv6’s control-message protocol; also carries Neighbor Discovery.' },
    VRRP: { full: 'Virtual Router Redundancy Protocol', desc: 'Lets several routers share a virtual gateway IP that fails over between them.' },
    DAI: { full: 'Dynamic ARP Inspection', desc: 'Switch feature that drops ARP packets not matching trusted IP–MAC bindings.' },
    SMB: { full: 'Server Message Block', desc: 'The Windows file-sharing protocol (port 445).' },
    SVI: { full: 'Switched Virtual Interface', desc: 'A virtual Layer 3 interface on a switch that acts as a VLAN’s gateway.' },
    TPID: { full: 'Tag Protocol Identifier', desc: 'The 0x8100 value that marks an Ethernet frame as 802.1Q-tagged.' },
    PCP: { full: 'Priority Code Point', desc: '3 bits in the 802.1Q tag giving the frame’s QoS priority.' },
    DEI: { full: 'Drop Eligible Indicator', desc: '1 bit in the 802.1Q tag marking frames that may be dropped first under congestion.' },
  },
};

export default chapter;
