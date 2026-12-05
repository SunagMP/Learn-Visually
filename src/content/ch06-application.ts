import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: DHCP (sequence) ───────────────────────── */
const dhcp: Lesson = {
  id: 'dhcp',
  title: 'DHCP: Getting an Address',
  minutes: 9,
  level: 'Beginner',
  summary: 'A brand-new device knows nothing about the network. Four quick messages give it an address and everything else it needs to get online.',
  bigIdea: 'DHCP is like the school office on your first day: it gives you a desk number, a map of the school and the name of a helper — all just for this term.',
  learn: [
    'The four settings every device needs to get online',
    'The four DHCP steps: Discover, Offer, Request, Acknowledge (DORA)',
    'Why the first messages are shouted to everyone',
    'How address loans are renewed, and how routers pass requests along',
    'What a 169.254.x.x address tells you',
  ],
  metrics: ['IP', 'Lease', 'State'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'c', label: 'New laptop', kind: 'laptop' },
      { id: 'r', label: 'Router (relay)', kind: 'router' },
      { id: 's', label: 'DHCP server', kind: 'server' },
    ],
    messages: [
      { from: 'c', to: 's', label: 'Boots with IP 0.0.0.0', tone: 'bad', note: true },
      { from: 'c', to: 'r', label: 'DHCPDISCOVER (broadcast)', tone: 'ctrl', detail: '0.0.0.0:68 → 255.255.255.255:67' },
      { from: 'r', to: 's', label: 'Relayed DISCOVER (unicast)', tone: 'ctrl', detail: 'giaddr = 10.0.5.1 (which subnet)' },
      { from: 's', to: 'c', label: 'DHCPOFFER 10.0.5.23', tone: 'res', detail: 'mask /24, gw .1, DNS, lease 24 h' },
      { from: 'c', to: 's', label: 'DHCPREQUEST 10.0.5.23', tone: 'req', detail: 'broadcast: “I take this offer”' },
      { from: 's', to: 'c', label: 'DHCPACK', tone: 'ok', detail: 'address is yours for 24 h' },
      { from: 'c', to: 's', label: 'Bound: 10.0.5.23/24', tone: 'ok', note: true },
      { from: 'c', to: 's', label: 'REQUEST (renew at T1)', tone: 'req', detail: 'unicast at 50% of the lease (12 h)' },
      { from: 's', to: 'c', label: 'ACK (lease extended)', tone: 'ok', detail: 'timer restarts: 24 h again' },
      { from: 'c', to: 's', label: 'No server? → 169.254.x.x', tone: 'bad', note: true },
    ],
  },
  steps: [
    {
      label: 'Blank slate',
      tag: 'problem',
      title: 'A device that knows nothing',
      body:
        'You open a new laptop and join the Wi-Fi. Before it can load a page, it needs four things:\n\n- an **IP address** (its own address)\n- a **subnet mask** (who is nearby)\n- a **gateway** (the door to the rest of the Internet)\n- a **DNS server** (who turns names into numbers)\n\n**DHCP** hands these out automatically.',
      analogy: 'It’s like a new student on the first day. They need a desk, to know who’s in their class, where the exit is, and who to ask for help.',
      deeper:
        'You open a new laptop and join the office Wi-Fi. Before it can load a single web page it needs four settings:\n\n- an **IP address** (who am I?)\n- a **subnet mask** (who is local?)\n- a **default gateway** (where do I send everything else?)\n- one or more **DNS servers** (who turns names into IPs?)\n\nTyping these by hand on every phone and laptop would be a nightmare. DHCP hands them out automatically.',
      scene: { upTo: 1 },
      metrics: { IP: '0.0.0.0', State: 'INIT' },
    },
    {
      label: 'Discover',
      tag: 'technique',
      title: 'D: “Is anyone in charge here?”',
      body:
        'The laptop has no address and doesn’t know who to ask. So it **broadcasts**: it sends one message to everyone nearby, asking “Is there a DHCP server here?” For now it names itself with its **MAC address** (a serial number built into its network chip). That’s the only name it has.',
      analogy: 'The new student stands in the hallway and calls out, “Hello? Where’s the school office?” Everyone nearby hears it.',
      deeper:
        'The laptop has no address and doesn’t know who to ask, so it **broadcasts** a DHCPDISCOVER over UDP from port 68 to port 67, destination `255.255.255.255`. Every device on the local segment receives it.\n\nIt identifies itself by its **MAC address**, the only identity it has right now.',
      callout: { kind: 'key', text: 'DHCP has to start by shouting to everyone. You can’t send a letter to a server whose address you don’t know, from an address you don’t have yet.' },
      scene: { upTo: 2 },
      metrics: { State: 'SELECTING' },
    },
    {
      label: 'Relay',
      tag: 'concept',
      title: 'The router passes the message along',
      body:
        'A **router** (a box that connects networks) does not pass shouts on to other networks. But in big buildings, the DHCP server is often far away. So the router acts as a **relay**. It catches the shout, adds a note saying which network it came from, and sends it straight to the server.',
      analogy: 'The hallway teacher hears the student and phones the main office: “There’s a new student in Room 5. Can you sort them out?”',
      deeper:
        'Routers do not forward broadcasts. In a big network the DHCP server usually lives in a central data-centre subnet, not on every floor.\n\nThe router acts as a **DHCP relay** (Cisco calls it `ip helper-address`). It catches the broadcast, writes its own interface address into the `giaddr` field and **unicasts** the request to the server. `giaddr` tells the server which pool to pick from: `10.0.5.0/24`.',
      scene: { upTo: 3 },
    },
    {
      label: 'Offer',
      tag: 'technique',
      title: 'O: “You can have 10.0.5.23”',
      body:
        'The server picks a free address and holds it for a moment. Then it sends an **offer**: the address, the subnet mask, the gateway, the DNS server and a **lease** of 24 hours. A lease is how long you may keep the address. If two servers answer, the laptop just picks one, usually the first.',
      analogy: 'The office replies: “You can have desk 23. Here’s your school map and your helper. The desk is yours for this term.”',
      deeper:
        'The server picks a free address from the pool, reserves it briefly and sends a **DHCPOFFER**. The offer carries the full kit as DHCP *options*: mask `255.255.255.0`, router `10.0.5.1`, DNS `10.0.0.53`, domain name and a **lease time** of 24 hours.\n\nIf two DHCP servers answer, the client simply picks one offer, usually the first.',
      scene: { upTo: 4 },
      metrics: { IP: '10.0.5.23 (offered)' },
    },
    {
      label: 'Request',
      tag: 'technique',
      title: 'R: “I’ll take that one”',
      body:
        'The laptop answers with a **request** naming the address it wants and the server it chose. It still shouts this to everyone. Why? So any other server that made an offer hears it and frees up the address it was holding. Many laptops also check that nobody else is already using the address.',
      analogy: 'The student says loudly, “I’ll take desk 23 from the main office!” Any other office that offered a desk hears this and gives theirs to someone else.',
      deeper:
        'The client replies with a **DHCPREQUEST** naming the offered address and the chosen server. It is *still a broadcast*, for a good reason: any other server that made an offer hears it and releases its reservation.\n\nMany clients also send an ARP probe for the address to make sure nobody else is already using it.',
      scene: { upTo: 5 },
      metrics: { State: 'REQUESTING' },
    },
    {
      label: 'Ack',
      tag: 'technique',
      title: 'A: “It’s yours!”',
      body:
        'The server writes down which device has which address, and until when. Then it sends an **ACK** (acknowledge), meaning “Confirmed!” The laptop sets itself up and is ready to go online. The whole thing usually takes less than a second. If the address is gone, the server says **NAK** (no) and the laptop starts over.',
      analogy: 'The office writes the student’s name next to desk 23 in its big book and says, “All set!”',
      deeper:
        'The server records the binding (MAC → IP, expiry time) and sends a **DHCPACK**. The laptop configures its interface and is ready to talk. The whole exchange usually takes well under a second.\n\nIf the address is no longer available, the server sends a **DHCPNAK** instead and the client starts over from Discover.',
      scene: { upTo: 7, hi: [5, 6] },
      metrics: { IP: '10.0.5.23/24', Lease: '24 h', State: 'BOUND' },
    },
    {
      label: 'Renew',
      tag: 'concept',
      title: 'Loans run out, so renew early',
      body:
        'The address is **borrowed**, not owned. Halfway through the lease, the laptop asks its server, “Can I keep it?” Usually the answer is yes, and the clock restarts. If that fails, it later asks any server at all. It only gives the address up when the lease fully runs out. Busy cafés use short leases; offices use long ones.',
      analogy: 'Halfway through term, the student checks with the office: “Can I keep desk 23?” Usually the answer is “Yes, for another term.”',
      deeper:
        'An address is **leased**, not owned. At **T1** (50% of the lease) the client unicasts a REQUEST straight to its server; a normal ACK restarts the clock. If that fails, at **T2** (87.5%) it broadcasts to *any* server. Only when the lease fully expires does it give up the address.\n\nShort leases (1 h) suit busy guest Wi-Fi; long leases (8 days) suit stable office desktops.',
      callout: { kind: 'tip', text: 'Want a printer to always get the same address? Set up a DHCP **reservation**, which saves one address for that device. Then all the settings stay in one place.' },
      scene: { upTo: 9, hi: [7, 8] },
      metrics: { Lease: '24 h (renewed)', State: 'RENEWING → BOUND' },
    },
    {
      label: 'APIPA',
      tag: 'example',
      title: '169.254.x.x means “nobody answered”',
      body:
        'If no DHCP server replies, the laptop gives itself a made-up address starting with **169.254**. This is called **APIPA**. Devices on the same cable can talk to each other, but there’s no gateway and no DNS, so no Internet. Seeing 169.254 is a big clue: the server is down, the relay is broken, or the cable or Wi-Fi isn’t really connected.',
      analogy: 'If nobody answers, the student just grabs any empty desk. They can chat with neighbours, but they don’t know the way out or who to ask for help.',
      deeper:
        'If no DHCP server replies, Windows and macOS fall back to **APIPA** (link-local): they pick a random `169.254.x.x/16` address after an ARP check. Two devices on the same cable can talk, but there is no gateway and no DNS, so no Internet.\n\nSeeing `169.254` in `ipconfig` is a classic clue: the DHCP server is down, the relay is misconfigured, or the cable or Wi-Fi association is broken.',
      callout: { kind: 'warn', text: 'A 169.254 address is not a fix. It’s a warning sign. Check that the DHCP server is running and that the relay points to it.' },
      scene: { upTo: 10, hi: [9] },
      metrics: { IP: '169.254.33.7', State: 'NO SERVER' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- DHCP hands out an **address, subnet mask, gateway and DNS** automatically.\n- **DORA**: Discover, Offer, Request, Acknowledge.\n- Discover and Request are shouted to everyone.\n- Routers pass requests along as a **relay**.\n- Addresses are borrowed, and renewed halfway through.\n- **169.254** means no server answered.',
      deeper:
        '- DHCP supplies **IP, mask, gateway and DNS** automatically.\n- **DORA**: Discover and Request are broadcasts; Offer and Ack carry the settings.\n- Routers forward it across subnets as a **DHCP relay** using `giaddr`.\n- Leases renew at **T1 (50%)** and **T2 (87.5%)**.\n- `169.254.x.x` means no DHCP server answered.\n\nTry it: `ipconfig /all` (Windows) or `ip addr` and `cat /var/lib/dhcp/*.leases` (Linux) show your lease.',
      scene: { upTo: 10 },
    },
  ],
  devNotes: [
    '`ipconfig /release` then `ipconfig /renew` (Windows) or `sudo dhclient -r && sudo dhclient` (Linux) forces a fresh DORA, which is useful after changing networks.',
    'In Docker and cloud VPCs the platform runs DHCP for you; a VM’s private IP usually stays the same for its lifetime, but don’t hard-code it, use DNS names.',
    'DHCP also pushes **search domains** and **MTU**; odd name resolution or MTU issues on a corporate network often come from DHCP options.',
    'A rogue DHCP server (someone’s home router plugged into the office LAN) can hand out a wrong gateway; switches defend with **DHCP snooping**.',
  ],
  interview: [
    {
      q: 'Explain the DHCP DORA process.',
      a: '**Discover**: the client broadcasts to find servers. **Offer**: a server proposes an address plus options (mask, gateway, DNS, lease). **Request**: the client broadcasts which offer it accepts, so other servers release theirs. **Ack**: the server confirms and records the lease. It runs over UDP 67/68 and the client then configures its interface.',
    },
    {
      q: 'How does DHCP work when the server is on a different subnet?',
      a: 'Broadcasts do not cross routers, so the router interface on the client’s subnet acts as a **DHCP relay**. It receives the broadcast, sets `giaddr` to its own interface IP and unicasts it to the server. The server uses `giaddr` to choose the right pool, replies to the relay, and the relay delivers it to the client.',
    },
    {
      q: 'A user’s PC shows 169.254.12.40. What happened and what do you check?',
      a: 'That is an APIPA link-local address: the client sent Discovers and got no reply. Check physical/Wi-Fi connectivity first, then whether the DHCP server is running and has free addresses in the pool, and whether the relay (`ip helper-address`) and any firewall between client and server allow UDP 67/68.',
    },
  ],
  pitfalls: [
    'Thinking DHCP assigns the address forever. It is a lease, and a device can get a different IP after it expires.',
    'Mixing static IPs inside the DHCP pool range, which creates duplicate-address conflicts.',
    'Assuming the gateway and DNS settings come from somewhere else. DHCP options set them, and wrong options break “only DNS” or “only the Internet”.',
  ],
};

/* ───────────────────────── Lesson: DNS (topology) ───────────────────────── */
const dns: Lesson = {
  id: 'dns',
  title: 'DNS: The Internet’s Phone Book',
  minutes: 13,
  level: 'Intermediate',
  summary: 'How a name like `shop.example.com` turns into a number like `203.0.113.10`: a walk through a chain of directories, then remembering the answer so you rarely walk it again.',
  bigIdea: 'DNS is like asking a helpful librarian for a phone number: they check a chain of directories for you, then jot the answer on a sticky note for next time.',
  learn: [
    'The DNS chain: root, TLD and authoritative servers',
    '“Find it for me” questions versus “point me the right way” questions',
    'Caching and TTL, and why DNS changes take time to show up',
    'The common record types: A, AAAA, CNAME, MX, NS, TXT',
    'How to look up names yourself with `dig` and `nslookup`, and what DoH does',
  ],
  metrics: ['Lookup time', 'Queries sent', 'Cache'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 90, y: 330, label: 'Your laptop', sub: 'stub resolver', info: 'The OS has a tiny “stub” resolver and cache. It just asks one configured resolver and waits for the final answer.' },
      { id: 'res', kind: 'dns', x: 300, y: 330, label: 'Recursive resolver', sub: '1.1.1.1 / ISP', info: 'Does the legwork: asks root, TLD and authoritative servers on your behalf, and caches everything it learns.' },
      { id: 'root', kind: 'dns', x: 460, y: 90, label: 'Root server', sub: '.', info: '13 named root server identities (a. to m.root-servers.net), served by roughly 1,900 anycast instances worldwide.' },
      { id: 'tld', kind: 'dns', x: 620, y: 210, label: 'TLD server', sub: '.com', info: 'Run by the TLD registry (Verisign for .com). Knows which name servers are authoritative for each domain.' },
      { id: 'auth', kind: 'dns', x: 700, y: 340, label: 'Authoritative', sub: 'ns1.example.com', info: 'Holds the actual zone file for example.com. Its answers are the source of truth.' },
    ],
    links: [
      { from: 'pc', to: 'res' },
      { from: 'res', to: 'root', dashed: true },
      { from: 'res', to: 'tld', dashed: true },
      { from: 'res', to: 'auth', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Names',
      tag: 'problem',
      title: 'People like names, computers need numbers',
      body:
        'You type `shop.example.com`. But Internet messages need a number address, like `203.0.113.10`. A name means nothing to a **router**. No single computer could store every name on Earth, because there are hundreds of millions! So **DNS** spreads the job across many servers in a chain. It also remembers answers it has already found.',
      analogy: 'It’s like knowing your friend’s name but needing their phone number to call. No single book holds every number on Earth, so you need help finding it.',
      deeper:
        'You type `shop.example.com`. IP packets need a destination like `203.0.113.10`, and a name is useless to a router.\n\nNo single server could store every name on Earth (there are over 360 million registered domains) and answer billions of queries per second. DNS solves this with a **distributed hierarchy** plus aggressive **caching**.',
      scene: {
        active: ['pc'],
        dim: ['root', 'tld', 'auth'],
        notes: [{ at: 'pc', text: 'shop.example.com\n= which IP?', pos: 'top' }],
      },
      metrics: { 'Queries sent': '0' },
    },
    {
      label: 'Resolver',
      tag: 'concept',
      title: 'Your laptop asks one helper',
      body:
        'Your computer asks one helper, called a **resolver**, for the answer. It might be your home router, your Internet company, or a public one like `1.1.1.1`. Your computer says, “Find the final answer for me.” That’s called a **recursive** question. If the helper already knows, it answers in a blink. Here, it doesn’t know yet.',
      analogy: 'You walk up to the library desk and ask, “What’s the number for Shop Example?” The librarian goes off to find out while you wait.',
      deeper:
        'Your OS sends a single **recursive query** to the resolver it got from DHCP (your router, your ISP, or a public one like `1.1.1.1` or `8.8.8.8`). Recursive means: *“give me the final answer, I won’t do the legwork.”*\n\nIt is a small UDP packet to port 53. If the resolver already has the answer cached, it replies in a few milliseconds. Here, its cache is empty.',
      scene: {
        active: ['pc', 'res'],
        hot: ['pc-res'],
        packets: [{ path: ['pc', 'res'], label: 'A shop.example.com?', tone: 'req' }],
        notes: [{ at: 'res', text: 'Cache miss', tone: 'bad', pos: 'top' }],
      },
      metrics: { 'Queries sent': '1', Cache: 'empty' },
    },
    {
      label: 'Root',
      tag: 'technique',
      title: 'Ask the root: “who handles .com?”',
      body:
        'The resolver starts at the top. Names are read **right to left**, and the very top is called the **root**. The root server doesn’t know the shop’s address. But it says, “I don’t know, but ask the `.com` servers.” This is a **referral** (pointing the way). Each server points a step closer to the answer.',
      analogy: 'The librarian first checks the big index at the front: “Names ending in .com? Go to aisle C.”',
      deeper:
        'The resolver starts at the top of the tree. Names are read **right to left**: `shop.example.com.` ends in an invisible dot, the **root**.\n\nThe root server doesn’t know the answer, but it gives a **referral**: “I don’t know shop.example.com, but here are the name servers for `.com`.” This is an **iterative query**: each server answers with the best it knows and the resolver keeps going.',
      callout: { kind: 'key', text: 'Your laptop tells the helper: “Find the final answer for me.” The helper asks each server: “Point me the right way.”' },
      scene: {
        active: ['res', 'root'],
        hot: ['res-root'],
        packets: [
          { path: ['res', 'root'], label: 'shop.example.com?', tone: 'req' },
          { path: ['root', 'res'], label: 'ask .com: a.gtld-servers', tone: 'ctrl', delay: 1.3 },
        ],
      },
      metrics: { 'Queries sent': '2' },
    },
    {
      label: 'TLD',
      tag: 'technique',
      title: 'Ask .com: “Who owns example.com?”',
      body:
        'Next the resolver asks a **TLD server**. TLD means top-level domain, the last part of a name, like `.com`. It doesn’t know the shop’s address either. But it knows which servers the owner of `example.com` picked: `ns1.example.com` and `ns2.example.com`. When you buy a website name, this is the list you set up.',
      analogy: 'In aisle C, the librarian finds a card: “For anything at example.com, ask the example.com office.”',
      deeper:
        'Next the resolver asks a **TLD server** for `.com`. It doesn’t hold the shop’s address either, but it knows which name servers the domain owner registered: `ns1.example.com` and `ns2.example.com` (an **NS** referral, plus their IPs as “glue”).\n\nWhen you buy a domain and set its name servers at your registrar, this is the record you are changing.',
      scene: {
        active: ['res', 'tld'],
        dim: ['root'],
        hot: ['res-tld'],
        packets: [
          { path: ['res', 'tld'], label: 'shop.example.com?', tone: 'req' },
          { path: ['tld', 'res'], label: 'NS ns1.example.com', tone: 'ctrl', delay: 1.3 },
        ],
      },
      metrics: { 'Queries sent': '3' },
    },
    {
      label: 'Authoritative',
      tag: 'technique',
      title: 'The official answer',
      body:
        'Finally, the resolver asks `ns1.example.com`. This is the **authoritative** server: the one that officially owns the answer. It replies that `shop.example.com` is `203.0.113.10`, and that the answer can be kept for 300 seconds. That time limit is the **TTL** (time to live). The other servers only pointed the way.',
      analogy: 'The example.com office has the real phone book for its own shops, so it reads out the correct number.',
      deeper:
        'Finally the resolver asks `ns1.example.com`, the **authoritative** server for the zone. It answers from its zone file: `shop.example.com A 203.0.113.10`, **TTL 300** seconds.\n\nThe reply has the *authoritative answer* flag set. Everyone else in the chain was only pointing the way.',
      scene: {
        active: ['res', 'auth'],
        dim: ['root', 'tld'],
        hot: ['res-auth'],
        packets: [
          { path: ['res', 'auth'], label: 'shop.example.com?', tone: 'req' },
          { path: ['auth', 'res'], label: 'A 203.0.113.10 TTL 300', tone: 'res', delay: 1.3 },
        ],
      },
      metrics: { 'Queries sent': '4', 'Lookup time': '≈ 80 ms (cold)' },
    },
    {
      label: 'Cache',
      tag: 'concept',
      title: 'Answer found, and remembered',
      body:
        'The resolver gives your laptop the address. It also **caches** (saves for later) everything it learned: who handles `.com`, who handles `example.com`, and the shop’s address. Each one is kept only for its own TTL. Next time anyone asks about `.com`, it skips the root. Your computer and browser keep small memories too.',
      analogy: 'The librarian jots every answer on a sticky note, so the next person who asks gets it straight away.',
      deeper:
        'The resolver returns the IP to your laptop and **caches every record it learned**: the `.com` referral (TTL 2 days), the NS records for example.com, and the A record (5 minutes).\n\nThe next person asking for anything under `.com` skips the root. The next one asking for `shop.example.com` within 5 minutes gets an instant reply. Your OS and browser keep their own small caches too.',
      scene: {
        active: ['pc', 'res'],
        dim: ['root', 'tld', 'auth'],
        packets: [{ path: ['res', 'pc'], label: '203.0.113.10', tone: 'res' }],
        tables: [
          {
            title: 'Resolver cache',
            cols: ['Name', 'Type', 'Value', 'TTL'],
            rows: [
              ['com.', 'NS', 'a.gtld-servers.net', '172800'],
              ['example.com.', 'NS', 'ns1.example.com', '86400'],
              ['shop.example.com.', 'A', '203.0.113.10', '300'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
      metrics: { Cache: '3 records' },
    },
    {
      label: 'TTL',
      tag: 'example',
      title: 'Second time: 2 ms instead of 80',
      body:
        'Two minutes later, a classmate asks for the same name. The resolver still has it saved, with 180 seconds left. It answers right away, with no trips to other servers. Most questions never leave the resolver, which is why DNS is so fast. When the TTL runs out, the note is thrown away and the next question goes out again.',
      analogy: 'A friend asks the librarian the same question. The sticky note is still on the desk, so the answer takes a second.',
      deeper:
        'Two minutes later a colleague asks for the same name. The resolver finds it in cache with **180 s left** and answers immediately, with no trip to root, TLD or authoritative.\n\nThat is why DNS scales: most lookups never leave the resolver. When the TTL reaches 0 the record is dropped and the next query walks the chain again (usually just the last hop, since the NS records are still cached).',
      scene: {
        active: ['pc', 'res'],
        dim: ['root', 'tld', 'auth'],
        hot: ['pc-res'],
        packets: [
          { path: ['pc', 'res'], label: 'A shop.example.com?', tone: 'req' },
          { path: ['res', 'pc'], label: 'cached: 203.0.113.10', tone: 'ok', delay: 1.2 },
        ],
        tables: [
          {
            title: 'Resolver cache (+120 s)',
            cols: ['Name', 'Type', 'Value', 'TTL'],
            rows: [
              ['com.', 'NS', 'a.gtld-servers.net', '172680'],
              ['example.com.', 'NS', 'ns1.example.com', '86280'],
              ['shop.example.com.', 'A', '203.0.113.10', '180'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
      metrics: { 'Lookup time': '≈ 2 ms (cached)', 'Queries sent': '0 upstream' },
    },
    {
      label: 'Records',
      tag: 'concept',
      title: 'Kinds of DNS records',
      body:
        'DNS stores different kinds of **records** (entries):\n\n- **A**: name → IPv4 address. **AAAA**: name → newer IPv6 address.\n- **CNAME**: a nickname that points to another name.\n- **MX**: where email for this name goes.\n- **NS**: which servers hold the official answers.\n- **TXT**: notes, often used to prove email is genuine.\n\nTry `dig shop.example.com AAAA`.',
      analogy: 'It’s like a contact card with several lines: street address, nickname, mailing address and a notes box.',
      deeper:
        '- **A**: name → IPv4. **AAAA**: name → IPv6.\n- **CNAME**: alias to another name (`www` → `shop.example.com`). Not allowed at the zone apex.\n- **MX**: which servers accept mail for the domain, with a priority.\n- **NS**: which servers are authoritative.\n- **TXT**: free text, used for SPF, domain verification and DKIM keys.\n\nQuery one yourself: `dig shop.example.com AAAA` or `nslookup -type=mx example.com`.',
      callout: { kind: 'tip', text: '`dig +trace shop.example.com` shows the whole walk, from the root to the official answer, one step at a time.' },
      scene: {
        active: ['auth'],
        dim: ['root', 'tld'],
        tables: [
          {
            title: 'example.com zone',
            cols: ['Name', 'Type', 'Value'],
            rows: [
              ['shop', 'A', '203.0.113.10'],
              ['shop', 'AAAA', '2001:db8::10'],
              ['www', 'CNAME', 'shop.example.com.'],
              ['@', 'MX', '10 mx1.example.com.'],
              ['@', 'TXT', '"v=spf1 include:… -all"'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Propagation',
      tag: 'tradeoff',
      title: 'Why changes take time',
      body:
        'You change your website’s address, but some people still reach the old one for hours. Nothing is broken. Resolvers keep their saved copy **until its TTL runs out**. Long TTLs mean fewer questions. Short TTLs mean changes show up faster. Before a move, shrink the TTL a day early, make the switch, then raise it again.',
      analogy: 'If a shop moves, librarians with old sticky notes keep giving out the old number until they throw those notes away.',
      deeper:
        'Change an A record and some users still hit the old IP for hours. Nothing is being pushed around the world: resolvers simply keep the **old cached copy until its TTL runs out**.\n\nHigh TTLs (1 day) mean fewer queries and resilience; low TTLs (60 s) mean fast changes. Plan migrations by **lowering the TTL a day ahead**, switching, then raising it again.',
      callout: { kind: 'warn', text: 'Some apps keep old answers even longer than the TTL. Leave the old server running for a while after you switch.' },
      scene: {
        active: ['res'],
        notes: [
          { at: 'res', text: 'still cached:\nold IP for 3,412 s', tone: 'bad', pos: 'top' },
          { at: 'auth', text: 'new IP\n198.51.100.7', tone: 'ok', pos: 'top' },
        ],
      },
    },
    {
      label: 'DoH',
      tag: 'technique',
      title: 'Secret DNS: DoH and DoT',
      body:
        'Normal DNS travels as plain, readable text. Anyone on the way, like café Wi-Fi, can see every name you look up. **DoH** hides DNS questions inside secure web traffic. **DoT** wraps them in **TLS** (the lock used by secure websites). This hides your question on its way. It doesn’t prove the answer is genuine; **DNSSEC** does that (chapter 7).',
      analogy: 'It’s like whispering your question to the librarian instead of shouting it across the room. Nobody nearby hears what you asked.',
      deeper:
        'Classic DNS travels as **plaintext UDP**: anyone on the path (café Wi-Fi, an ISP) can see and even tamper with every name you look up.\n\n**DoH** wraps queries in HTTPS on port 443, so they look like normal web traffic. **DoT** uses TLS on port 853. Browsers such as Firefox and Chrome can use DoH directly. Encryption protects the *path* to the resolver. It doesn’t prove the records are genuine; that is DNSSEC’s job (chapter 7).',
      scene: {
        active: ['pc', 'res'],
        hot: ['pc-res'],
        packets: [
          { path: ['pc', 'res'], label: '🔒 HTTPS :443 (DoH)', tone: 'ok' },
          { path: ['res', 'pc'], label: '🔒 answer', tone: 'ok', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- DNS is a chain: **root → TLD → authoritative**.\n- You ask one helper; it follows the pointers for you.\n- Answers are saved for their **TTL**, so changes take time.\n- Common records: **A, AAAA, CNAME, MX, NS, TXT**.\n- **DoH/DoT** hide your questions on the way.',
      deeper:
        '- DNS is a **hierarchy**: root → TLD → authoritative.\n- Your laptop sends one **recursive** query; the resolver follows **iterative** referrals.\n- Every answer is **cached for its TTL**; “propagation” is cache expiry.\n- Know your records: **A, AAAA, CNAME, MX, NS, TXT**.\n- **DoH/DoT** encrypt the query path.\n\nTry it: `dig +trace example.com` and `nslookup example.com 1.1.1.1`.',
      scene: { active: ['pc', 'res', 'root', 'tld', 'auth'] },
    },
  ],
  devNotes: [
    'Debug with `dig name +short`, `dig @8.8.8.8 name` (ask a specific resolver) and `dig +trace name`. On Windows, `nslookup` and `Resolve-DnsName` work.',
    'Flush local caches when testing: `ipconfig /flushdns` (Windows), `sudo resolvectl flush-caches` (systemd) or `sudo dscacheutil -flushcache` (macOS).',
    'Many runtimes cache DNS themselves (the JVM’s `networkaddress.cache.ttl`, connection pools holding old IPs). Long-lived services can miss a failover until they reconnect.',
    'In Kubernetes, short names go through `ndots` search domains, so one lookup can become 4–5 queries; use fully qualified names (trailing dot) in hot paths.',
    'Use a CNAME (or your provider’s ALIAS/flattening) to point at cloud load balancers whose IPs change; never hard-code their IPs.',
  ],
  interview: [
    {
      q: 'What happens, DNS-wise, when you type a URL into a browser?',
      a: 'The browser and OS check their caches, then the stub resolver sends a recursive query to the configured resolver. On a miss, the resolver asks a root server (referral to the TLD), the TLD server (referral to the domain’s NS), then the authoritative server, which returns the A/AAAA record. The resolver caches each answer for its TTL and returns the IP.',
    },
    {
      q: 'What is the difference between a recursive and an iterative query?',
      a: 'A **recursive** query asks the server to return the final answer, doing whatever lookups are needed; clients send these to resolvers. An **iterative** query just asks for the best answer the server has, often a referral to a server closer to the answer. Resolvers use iterative queries when walking root → TLD → authoritative.',
    },
    {
      q: 'You changed a DNS record an hour ago but some users still reach the old server. Why?',
      a: 'Resolvers and clients cached the old record and will keep it until its TTL expires; if the TTL was 24 h, that is up to a day. There is no global push. Mitigate by lowering the TTL well before planned changes, keeping the old target alive during the transition, and checking with `dig @resolver` to see what different resolvers return.',
    },
    {
      q: 'Why can’t you put a CNAME at the root of a domain (example.com)?',
      a: 'A CNAME says “this name is an alias, look there instead”, so it can’t coexist with other records at the same name. The zone apex must have SOA and NS records (and usually MX), so a CNAME there would conflict. Providers offer ALIAS/ANAME or CNAME flattening, which resolves the target server-side and returns A records.',
    },
  ],
  pitfalls: [
    'Believing DNS “propagates”. Caches simply expire on their own schedule, controlled by the TTL you set earlier.',
    'Thinking DNS is always UDP. Large responses (DNSSEC, many records) fall back to TCP port 53, so firewalls must allow both.',
    'Assuming DoH makes DNS answers trustworthy. It encrypts the transport; authenticity needs DNSSEC.',
    'Debugging with `ping` alone: it uses the OS cache. Use `dig` against a specific resolver to see what the world sees.',
  ],
};

/* ───────────────────────── Lesson: HTTP basics (sequence) ───────────────────────── */
const httpBasics: Lesson = {
  id: 'http-basics',
  title: 'HTTP Basics',
  minutes: 11,
  level: 'Beginner',
  summary: 'Every web page and app is a simple conversation: you send a request saying what you want, and the server sends back a response with a status code saying how it went.',
  bigIdea: 'HTTP is like ordering at a restaurant: you tell the waiter what you want (a request), and the kitchen sends back your food with a note saying how it went (a response).',
  learn: [
    'What’s inside an HTTP request and response',
    'Methods (like GET and POST) and the five groups of status codes',
    'Why HTTP forgets you, and how cookies help it remember',
    'Reusing connections and saved copies (ETag, 304)',
    'Reading `curl -v` output and simple API rules (REST)',
  ],
  metrics: ['Method', 'Status', 'Connection'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'c', label: 'Browser / client', kind: 'laptop' },
      { id: 's', label: 'Web server', kind: 'server' },
    ],
    messages: [
      { from: 'c', to: 's', label: 'TCP (+ TLS) connection open', tone: 'ctrl', note: true },
      { from: 'c', to: 's', label: 'GET /api/cart HTTP/1.1', tone: 'req', detail: 'Host, Accept, User-Agent' },
      { from: 's', to: 'c', label: '200 OK + Set-Cookie', tone: 'res', detail: 'Content-Type: application/json' },
      { from: 'c', to: 's', label: 'GET /api/cart  Cookie: sid', tone: 'req', detail: 'If-None-Match: "v7" · same TCP conn' },
      { from: 's', to: 'c', label: '304 Not Modified', tone: 'res', detail: 'ETag matched, no body sent' },
      { from: 'c', to: 's', label: 'POST /api/cart/items', tone: 'req', detail: 'body: {"sku":"A42","qty":1}' },
      { from: 's', to: 'c', label: '201 Created', tone: 'ok', detail: 'Location: /api/cart/items/42' },
      { from: 'c', to: 's', label: 'GET /api/orders/999', tone: 'req' },
      { from: 's', to: 'c', label: '404 Not Found', tone: 'bad', detail: 'client asked for something missing' },
    ],
  },
  steps: [
    {
      label: 'The idea',
      tag: 'problem',
      title: 'Connected. Now what do we say?',
      body:
        'DNS found the address. TCP opened a reliable line. But a line just carries bytes back and forth. The browser and server need a shared **language** for “give me this page” and “here it is.” That language is **HTTP**. Its messages are plain text: one request, then one response.',
      analogy: 'You’ve sat down in a restaurant. Now you need a way of ordering that the waiter understands.',
      deeper:
        'DNS gave us an IP, TCP gave us a reliable byte stream (and TLS made it private). But a byte stream is just bytes. Browser and server need a shared **language** for “give me this page” and “here it is”.\n\nThat language is **HTTP**: human-readable text messages, one request and one response at a time. Once you can read them, you can debug almost any web problem.',
      scene: { upTo: 1 },
      metrics: { Connection: 'open' },
    },
    {
      label: 'Request',
      tag: 'concept',
      title: 'What’s inside a request',
      body:
        'A request has three parts:\n\n- **A first line**: what to do, and where. `GET /api/cart` means “give me the cart.”\n- **Headers**: extra notes, like which website you want (`Host`).\n- **A body** (optional): data you send, like a form.\n\nThe **method** is the action: `GET` read, `POST` create, `PUT` replace, `DELETE` remove.',
      analogy: 'It’s like an order slip: what you want, a few notes like “no onions”, and sometimes extra details attached.',
      deeper:
        'A request has three parts:\n\n- **Request line**: method, path and version, `GET /api/cart HTTP/1.1`.\n- **Headers**: `Name: value` lines such as `Host: shop.example.com` (required, so one IP can host many sites), `Accept: application/json`, `Authorization`, `User-Agent`.\n- A blank line, then an optional **body** (for POST/PUT/PATCH).\n\nThe method says *what* to do: `GET` read, `POST` create, `PUT` replace, `PATCH` modify, `DELETE` remove.',
      scene: { upTo: 2 },
      metrics: { Method: 'GET' },
    },
    {
      label: 'Response',
      tag: 'concept',
      title: 'What’s inside a response',
      body:
        'The response looks similar. First comes a **status line**, like `200 OK`, which means “all good.” Next come headers, such as what kind of data is coming and how long it may be saved. Then comes the **body**: the actual stuff. Here it’s JSON (data in a neat text format), but it could be a page or a picture.',
      analogy: 'The waiter brings your food with a little note: “Here’s your pasta. It’s hot. Enjoy!”',
      deeper:
        'The response mirrors it: a **status line** `HTTP/1.1 200 OK`, headers, a blank line, then the body.\n\nKey headers: `Content-Type` (how to interpret the body), `Content-Length`, `Cache-Control`, `ETag` (a version fingerprint) and `Set-Cookie`. The body here is JSON, but it could be HTML, an image or a video chunk.',
      scene: { upTo: 3 },
      metrics: { Status: '200 OK' },
    },
    {
      label: 'Status codes',
      tag: 'concept',
      title: 'Five groups of status codes',
      body:
        'Every response has a three-digit **status code**. The first digit tells you the group:\n\n- **1xx**: hold on, more is coming.\n- **2xx**: success! (`200 OK`)\n- **3xx**: look somewhere else, or use your saved copy.\n- **4xx**: *you* asked for something wrong (`404 Not Found`).\n- **5xx**: *the server* broke (`500`).',
      analogy: '2xx is “Here’s your meal.” 4xx is “That’s not on the menu.” 5xx is “Sorry, something went wrong in the kitchen.”',
      deeper:
        '- **1xx** informational (`101 Switching Protocols`)\n- **2xx** success (`200 OK`, `201 Created`, `204 No Content`)\n- **3xx** redirect or cache (`301`, `302`, `304 Not Modified`)\n- **4xx** *the client* got something wrong (`400`, `401` not logged in, `403` forbidden, `404`, `429` too many requests)\n- **5xx** *the server* failed (`500`, `502 Bad Gateway`, `503`, `504 Gateway Timeout`)',
      callout: { kind: 'key', text: '4xx: fix your request. 5xx: fix the server. Knowing just that tells you where to start looking.' },
      scene: { upTo: 3, hi: [2] },
    },
    {
      label: 'Stateless',
      tag: 'concept',
      title: 'HTTP forgets you, so cookies remember',
      body:
        'HTTP is **stateless**: each request stands alone, and the server forgets you right after. So how does a website know you’re logged in? The first response hands your browser a **cookie**, a small ID tag. Your browser shows that tag with every later request. The server reads it and knows it’s you.',
      analogy: 'The waiter forgets faces. So they hand you a numbered ticket, and you show it every time you order something.',
      deeper:
        'HTTP is **stateless**: each request stands alone, and the server keeps no memory of the previous one. So how does a site know you are logged in?\n\nThe first response included `Set-Cookie: sid=8f3a…; HttpOnly; Secure; SameSite=Lax`. The browser now attaches `Cookie: sid=8f3a…` to every request to that site. The server looks up the session (or verifies a signed token) and knows who you are.',
      callout: { kind: 'tip', text: 'For login cookies, always turn on `HttpOnly` (page scripts can’t read it), `Secure` (only sent over HTTPS) and `SameSite` (blocks sneaky requests from other sites).' },
      scene: { upTo: 4, hi: [3] },
    },
    {
      label: 'Keep-alive',
      tag: 'technique',
      title: 'Reuse the line, reuse the copy',
      body:
        'The second request used the **same connection**, so no new handshake was needed. That saves time. It also asked, “I have version v7. Has it changed?” It hadn’t, so the server replied **304 Not Modified** with no body. The browser reused its saved copy. That saves data, though it still costs one round trip.',
      analogy: 'You stay at the same table instead of leaving and coming back. When you ask “Is the soup still the same?”, the waiter just says “Yes!” instead of bringing a new bowl.',
      deeper:
        'The second GET travelled on the **same TCP connection**. HTTP/1.1 keeps connections alive by default, saving the TCP and TLS handshakes (1–3 round trips) on every request.\n\nIt also sent `If-None-Match: "v7"`, the ETag from last time. Nothing changed, so the server answered **304 Not Modified** with no body and the browser reused its cached copy. That saves bandwidth, though it still costs a round trip.',
      scene: { upTo: 5, hi: [3, 4] },
      metrics: { Status: '304 Not Modified', Connection: 'reused (keep-alive)' },
    },
    {
      label: 'REST',
      tag: 'technique',
      title: 'REST: things plus actions',
      body:
        '**REST** is a simple style for building APIs (ways for programs to talk). Web addresses name **things**, and methods are the **actions**:\n\n- `GET /api/cart/items`: list the items\n- `POST /api/cart/items`: add one\n- `DELETE /api/cart/items/42`: remove one\n\nGET, PUT and DELETE are safe to repeat. POST is not: repeat it and you add twice.',
      analogy: 'The menu lists dishes (things), and you say what to do with them: show me, add one, take it away. Say “add a pizza” twice and you get two pizzas!',
      deeper:
        '**REST** is a convention for APIs: URLs name **resources** (nouns), methods are the **verbs**.\n\n- `GET /api/cart/items`: list\n- `POST /api/cart/items`: create, returns `201` + `Location`\n- `PATCH /api/cart/items/42`: change quantity\n- `DELETE /api/cart/items/42`: remove, returns `204`\n\nGET, PUT and DELETE are **idempotent** (repeating them has the same effect), so they are safe to retry. POST is not.',
      scene: { upTo: 7, hi: [5, 6] },
      metrics: { Method: 'POST', Status: '201 Created' },
    },
    {
      label: 'Errors',
      tag: 'example',
      title: 'When things go wrong',
      body:
        'Ask for an order that doesn’t exist and you get **404**. That’s a mistake on your side. A **502** or **504** is different. It comes from a server in the middle, and means the app behind it crashed or was too slow. Good APIs also explain the error in the body. And they never say `200 OK` when something failed.',
      analogy: '“We don’t have that dish” is a 404. “The waiter couldn’t reach the kitchen” is a 502. A good waiter never says “Here’s your meal!” and hands you an empty plate.',
      deeper:
        'Asking for an order that doesn’t exist gets **404**, a client-side problem. Compare that with a **502** or **504** from a reverse proxy, which means the app *behind* it crashed or timed out.\n\nGood APIs return a JSON error body as well (`{"error":"order_not_found"}`) so clients can react without parsing text. Never return `200 OK` with an error inside it; monitoring and retries depend on the status code.',
      scene: { upTo: 9, hi: [7, 8] },
      metrics: { Method: 'GET', Status: '404 Not Found' },
    },
    {
      label: 'curl -v',
      tag: 'example',
      title: 'Watch the conversation with curl -v',
      body:
        '**curl** is a tool that sends web requests from your terminal. Add `-v` and it shows everything:\n\n- Lines starting with `*`: connection info.\n- Lines starting with `>`: what you sent.\n- Lines starting with `<`: what came back.\n\nTry `curl -v https://example.com` and read each line. It’s the full script of the conversation.',
      analogy: 'It’s like having a recording of you and the waiter talking, so you can check exactly what each of you said.',
      deeper:
        '`curl -v https://shop.example.com/api/cart` prints everything:\n\n- `*` lines: connection info (DNS, TCP connect, TLS version and certificate)\n- `>` lines: the request you sent (`> GET /api/cart HTTP/2`, `> Host: …`)\n- `<` lines: the response (`< HTTP/2 200`, `< content-type: application/json`)\n\nAdd `-H "Authorization: Bearer …"` for headers, `-X POST -d @body.json` for a body and `-w "%{time_total}\\n"` for timing.',
      callout: { kind: 'tip', text: 'In your browser’s DevTools, open Network, right-click a request and choose “Copy as cURL”. Now you can replay it in your terminal.' },
      scene: { upTo: 9, hi: [1, 2] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A request says **what you want**; a response says **how it went** and brings the data.\n- **4xx** = your mistake, **5xx** = the server’s mistake.\n- HTTP forgets you; **cookies** help it remember.\n- Connections and saved copies get reused to save time.\n- **REST** uses addresses for things and methods for actions.',
      deeper:
        '- Request = **method + path + headers + optional body**; response = **status + headers + body**.\n- **4xx** = client problem, **5xx** = server problem.\n- HTTP is **stateless**; cookies or tokens carry identity.\n- **Keep-alive** reuses connections; **ETag/304** reuses cached bodies.\n- REST maps resources to URLs and actions to methods.\n\nTry it: `curl -v https://example.com` and read each `>` and `<` line.',
      scene: { upTo: 9 },
    },
  ],
  devNotes: [
    'Use the right status codes: `201` + `Location` on create, `204` on delete, `409` on conflicts, `422` on validation errors, `429` with `Retry-After` when rate limiting.',
    'Only retry idempotent requests automatically; for POST, use an **idempotency key** header so a retried payment isn’t charged twice.',
    'Reuse HTTP clients (`requests.Session`, a single `HttpClient`, `fetch` with keep-alive agents) instead of creating one per request.',
    'Set `Cache-Control` deliberately: `no-store` for private data, `max-age=31536000, immutable` for hashed static assets.',
  ],
  interview: [
    {
      q: 'What does it mean that HTTP is stateless, and how do web apps keep users logged in?',
      a: 'Each request is independent; the protocol keeps no memory between them. Apps add state at a higher level: the server issues a session cookie (an ID mapped to server-side session data) or a signed token such as a JWT, and the client sends it on every request. The server then reconstructs “who is this” for each request.',
    },
    {
      q: 'Explain the difference between 401, 403 and 404.',
      a: '**401 Unauthorized** really means unauthenticated: no valid credentials, so log in. **403 Forbidden**: we know who you are, but you aren’t allowed. **404 Not Found**: the resource doesn’t exist, which some APIs also return instead of 403 to avoid revealing that a resource exists.',
    },
    {
      q: 'What is idempotency and why does it matter for retries?',
      a: 'An operation is idempotent if doing it once or many times has the same effect. GET, PUT and DELETE are idempotent; POST usually isn’t. Networks fail mid-request, so clients and proxies retry. Retrying a non-idempotent POST could create duplicate orders, which is why APIs use idempotency keys for such operations.',
    },
  ],
  pitfalls: [
    'Returning `200 OK` with `{"error": …}` in the body, which breaks monitoring, caching and retry logic.',
    'Treating `502`/`504` as “the app returned an error”. They come from a proxy that couldn’t reach or wait for the app.',
    'Using GET for actions that change data; crawlers, prefetchers and retries will trigger them.',
    'Forgetting the `Host` header matters: hitting a server by IP often returns a default site or a certificate error.',
  ],
};

/* ───────────────────────── Lesson: HTTP versions (custom HolBlocking) ───────────────────────── */
const httpVersions: Lesson = {
  id: 'http-versions',
  title: 'HTTP/1.1 vs HTTP/2 vs HTTP/3',
  minutes: 14,
  level: 'Advanced',
  summary: 'All three versions speak the same language. What changed is how they share the connection, so that one slow piece doesn’t hold up everything else.',
  bigIdea: 'HTTP versions are like supermarket checkouts: HTTP/1.1 is one queue where everyone waits, HTTP/2 mixes everyone’s shopping on one belt, and HTTP/3 gives each shopper their own belt.',
  learn: [
    'Why HTTP/1.1 makes requests wait in line',
    'How HTTP/2 mixes many requests on one connection',
    'Why one lost packet still freezes all of HTTP/2',
    'How HTTP/3 over QUIC fixes that, and starts up faster',
    'When newer versions don’t help, and how to check which one you’re using',
  ],
  metrics: ['Protocol', 'Transport', 'Handshake'],
  visual: { type: 'custom', widget: 'HolBlocking' },
  steps: [
    {
      label: 'The page',
      tag: 'problem',
      title: 'A page is dozens of downloads',
      body:
        'A web page is made of lots of files, often 70 or more: text, styles, code, fonts and pictures. With **HTTP/1.1**, one connection fetches one file at a time. The next file can’t start until the last one is completely done. Press play in the widget. Three files go one after another, so their times add up.',
      analogy: 'Imagine one checkout where each shopper must finish paying before the next one can even start unloading.',
      deeper:
        'A typical page loads 70+ resources: HTML, CSS, JS, fonts, images. With **HTTP/1.1** a connection carries one request/response at a time: `style.css` can’t start until `index.html` has completely finished.\n\nPress play in the widget: three files, one connection, strictly in sequence. The total time is the sum of all three.',
      scene: { mode: 'h1', loss: false },
      metrics: { Protocol: 'HTTP/1.1', Transport: 'TCP', Handshake: 'TCP + TLS = 2 RTT' },
    },
    {
      label: 'H1 HOL',
      tag: 'concept',
      title: 'Stuck behind a slow shopper',
      body:
        'If the first file is slow, everything behind it waits. That’s called **head-of-line blocking**: one slow thing at the front holds up the whole line. Browsers fight this by opening up to **6 connections** to each website. But each extra connection needs its own handshake and its own slow warm-up.',
      analogy: 'One shopper with a card that won’t work holds up the whole queue. So the store opens 6 checkouts, but each one needs its own cashier.',
      deeper:
        'If the first response is slow (or a packet in it is lost), everything queued behind it waits. That is **head-of-line (HOL) blocking**: one slow item at the front blocks the whole line.\n\nBrowsers work around it by opening **up to 6 TCP connections per host**, and developers used to shard domains, inline CSS and concatenate files. Every extra connection costs its own handshake and its own slow-start.',
      callout: { kind: 'key', text: 'HTTP/1.1 had an idea called pipelining: sending requests without waiting. But answers still had to come back in order, and some boxes in the middle broke it, so browsers switched it off.' },
      scene: { mode: 'h1', loss: true },
    },
    {
      label: 'H2 framing',
      tag: 'technique',
      title: 'HTTP/2: chopped up and mixed together',
      body:
        '**HTTP/2** speaks the same language, but chops every message into small **frames**. Each frame has a **stream ID**, a tag saying which file it belongs to. Frames from many files share **one connection**, all mixed together, and get sorted at the other end. It also shrinks repeated headers, so the same notes aren’t sent again and again.',
      analogy: 'Now one cashier scans items from everyone’s baskets, mixed on one belt. Each item has a coloured sticker, so it lands in the right bag.',
      deeper:
        '**HTTP/2** (2015) keeps the same semantics but splits every message into small **binary frames** tagged with a **stream ID**. Frames from many streams interleave on **one TCP connection**, and the receiver reassembles them per stream.\n\nIt also adds **HPACK** header compression: repeated headers like cookies and user-agent are sent once and then referenced by index, often shrinking headers by 80–90%.',
      callout: { kind: 'tip', text: 'With HTTP/2, drop old HTTP/1 tricks like spreading files across lots of website names. They now slow things down.' },
      scene: { mode: 'h2', loss: false },
      metrics: { Protocol: 'HTTP/2', Transport: 'TCP (1 connection)' },
    },
    {
      label: 'H2 + loss',
      tag: 'tradeoff',
      title: 'One lost packet stalls every stream',
      body:
        'Now turn on loss. To HTTP/2, the files are separate. But underneath, **TCP** sees one long line of data that must stay in order. If one piece of `style.css` is lost, TCP holds back **everything** after it, even pieces of other files that arrived fine. On bumpy phone networks, HTTP/2 can even be slower than HTTP/1.1.',
      analogy: 'If one item on the shared belt won’t scan, the whole belt stops, even for shoppers whose items are fine.',
      deeper:
        'Now toggle loss. HTTP/2 streams are independent *to HTTP*, but TCP sees one ordered byte stream. When a single packet carrying a `style.css` frame is lost, TCP **holds back every byte after it**, including `index.html` and `app.js` frames that arrived fine, until the retransmission lands.\n\nThe HOL blocking has moved down from HTTP into **TCP**. On lossy mobile networks with 2% loss, HTTP/2 can even lose to six HTTP/1.1 connections.',
      scene: { mode: 'h2', loss: true },
    },
    {
      label: 'H3 + loss',
      tag: 'technique',
      title: 'HTTP/3: streams that don’t wait for each other',
      body:
        '**HTTP/3** runs on **QUIC**, a delivery system built on **UDP**. QUIC does TCP’s job, keeping data complete and in order, but **for each file separately**. In the widget, only `style.css` waits for its missing piece. `index.html` and `app.js` keep flowing. A lost piece only slows down its own file.',
      analogy: 'Now every shopper gets their own little belt. If one item won’t scan, only that shopper waits.',
      deeper:
        '**HTTP/3** (RFC 9114, 2022) runs over **QUIC**, a transport built on **UDP**. QUIC implements reliability, ordering and congestion control itself, but **per stream**.\n\nIn the widget, only `style.css` waits for its retransmission; `index.html` and `app.js` keep flowing. Headers use **QPACK**, a variant of HPACK that tolerates out-of-order delivery.',
      callout: { kind: 'key', text: 'Lose one packet: HTTP/2 stalls every file. HTTP/3 stalls only the file that lost data.' },
      scene: { mode: 'h3', loss: true },
      metrics: { Protocol: 'HTTP/3', Transport: 'QUIC over UDP' },
    },
    {
      label: '0-RTT',
      tag: 'concept',
      title: 'Faster hellos: 1-RTT and 0-RTT',
      body:
        'With TCP plus security, a browser waits **2 round trips** before it can ask for anything. QUIC does its hello and its security setup together, in **1 round trip**. If you visited recently, it can even send the request in its very first message. That’s **0-RTT**: zero waiting. On a slow phone network, that saves a noticeable chunk of time.',
      analogy: 'Regular customers don’t wait to be greeted. They walk straight in and put their shopping on the belt.',
      deeper:
        'TCP + TLS 1.3 needs **2 round trips** before the first request. QUIC merges the transport and TLS 1.3 handshakes into **1 RTT**. When resuming a recent session it can send the request in the very first packet: **0-RTT**.\n\nOn a 150 ms mobile path that is 150–300 ms saved on every new connection, which is very noticeable for the first page view.',
      callout: { kind: 'warn', text: 'A sneaky attacker can copy and resend 0-RTT data. Servers should only allow it for safe requests, like just reading a page.' },
      scene: { mode: 'h3', loss: false },
      metrics: { Handshake: '1 RTT (0-RTT on resume)' },
    },
    {
      label: 'Migration',
      tag: 'concept',
      title: 'Switch from Wi-Fi to 5G without dropping',
      body:
        'A TCP connection is tied to your address and port. Walk outside, switch from Wi-Fi to 5G, and your address changes. Every connection breaks and must start over. QUIC gives each connection a **connection ID** instead. Your phone keeps using the same ID from its new address, and the download just carries on.',
      analogy: 'It’s like the shop knowing you by your loyalty card, not by which door you walked in. Switch doors and they still know it’s you.',
      deeper:
        'A TCP connection is pinned to its 4-tuple. Walk out of the office, switch from Wi-Fi to 5G, and your IP changes, so every connection breaks and must re-handshake.\n\nQUIC identifies connections by a **connection ID**, not by IP and port. The phone keeps sending with the same ID from its new address and the transfer simply continues. That is great for video calls and downloads on the move.',
      scene: { mode: 'h3', loss: true },
    },
    {
      label: 'Trade-offs',
      tag: 'tradeoff',
      title: 'HTTP/3 isn’t free',
      body:
        'HTTP/3 has costs too:\n\n- Some office **firewalls** (guards that block traffic) block it, so browsers keep HTTP/2 as a backup.\n- It runs inside apps, not the operating system, so it uses more computer effort.\n- On smooth, fast networks, it’s only a little faster.\n\nToday about a third of web traffic uses HTTP/3. HTTP/2 still does most of the work.',
      analogy: 'Giving every shopper their own belt is great, but it costs more to run, and some malls won’t allow it.',
      deeper:
        '- Some corporate firewalls **block UDP/443**, so browsers always keep a TCP fallback. Servers advertise h3 with an `Alt-Svc` header or an **HTTPS DNS record**.\n- QUIC runs in user space, so it uses **more CPU** per byte than kernel TCP.\n- On clean, low-loss networks the gain over HTTP/2 is small.\n\nIn 2026 roughly a third of web traffic uses HTTP/3, mostly via CDNs and big platforms; HTTP/2 is still the workhorse.',
      scene: { mode: 'h2', loss: true },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **HTTP/1.1**: one file at a time per connection, so files wait in line.\n- **HTTP/2**: many files mixed on one connection, but one lost packet stalls them all.\n- **HTTP/3**: built on QUIC, so a lost packet only stalls its own file.\n- HTTP/3 also starts faster and survives network switches.\n- All three speak the same language.',
      deeper:
        '- **HTTP/1.1**: text, one request at a time per connection, so application-level HOL and 6-connection hacks.\n- **HTTP/2**: binary frames, multiplexed streams, HPACK, but **TCP HOL** on loss.\n- **HTTP/3**: QUIC over UDP, per-stream recovery, 1-RTT/0-RTT setup, connection migration.\n- The semantics never changed: methods, headers and status codes are identical.\n\nTry it: `curl -I --http3 https://cloudflare.com` or DevTools → Network → enable the *Protocol* column.',
      scene: { mode: 'h3', loss: true },
    },
  ],
  devNotes: [
    'Check the negotiated protocol with `curl -sI --http2 -o /dev/null -w "%{http_version}\\n" https://site` or DevTools’ *Protocol* column (`h2`, `h3`).',
    'Behind a load balancer, the client side may be h2/h3 while the hop to your app is HTTP/1.1. That is fine, but tune keep-alive and pool sizes on that hop.',
    'gRPC requires HTTP/2 end to end; make sure every proxy in the path speaks h2 (including `h2c` for cleartext inside a cluster).',
    'Ensure UDP 443 is open on your edge if you enable HTTP/3, and watch for clients silently falling back to TCP.',
  ],
  interview: [
    {
      q: 'What problem does HTTP/2 multiplexing solve, and what problem remains?',
      a: 'It removes HTTP-level head-of-line blocking: many requests share one connection as interleaved frames with stream IDs, so a slow response doesn’t block others and you no longer need 6 connections. The remaining problem is **TCP** HOL blocking: a single lost packet makes TCP withhold all later bytes, stalling every stream until the retransmission arrives.',
    },
    {
      q: 'Why is HTTP/3 built on UDP instead of a new transport protocol?',
      a: 'New IP protocols can’t get through the Internet’s middleboxes (NATs, firewalls) and would need kernel changes everywhere. UDP already passes almost everywhere, so QUIC builds reliability, congestion control and encryption on top of it in user space. That also lets QUIC evolve quickly through app and library updates instead of OS releases.',
    },
    {
      q: 'What is 0-RTT and what is its risk?',
      a: 'With TLS 1.3 / QUIC session resumption, the client can send application data in its first flight using keys from a previous session, so there is zero round trips of waiting. The risk is **replay**: an attacker can resend that early data. Servers should only accept 0-RTT for idempotent, safe requests and reject it for things like payments.',
    },
  ],
  pitfalls: [
    'Believing HTTP/2 or HTTP/3 change your API. Methods, headers and status codes are the same; only the wire format changes.',
    'Assuming HTTP/3 is always faster. On clean networks, or where UDP is throttled, HTTP/2 can match or beat it.',
    'Keeping HTTP/1-era hacks (domain sharding, sprite sheets) on HTTP/2, which defeats multiplexing and HPACK.',
  ],
};

/* ───────────────────────── Lesson: Other application protocols (topology) ───────────────────────── */
const otherProtocols: Lesson = {
  id: 'other-app-protocols',
  title: 'Email, SSH, FTP & Friends',
  minutes: 11,
  level: 'Beginner',
  summary: 'The web isn’t the only thing online. Email, remote control, file copying and live chat each have their own rules and their own port.',
  bigIdea: 'The Internet is like a town full of services — a post office for email, a locked tunnel for remote control, walkie-talkies for live chat — all sharing the same streets, each with its own door.',
  learn: [
    'How an email travels: SMTP to send, MX to find, IMAP or POP3 to read',
    'What SSH lets you do on a faraway computer',
    'Why old FTP is unsafe and SFTP replaced it',
    'How WebSocket turns a web connection into a live two-way line',
    'Where gRPC fits when servers talk to each other',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 90, y: 215, label: 'Alice’s laptop', sub: 'mail app · terminal', info: 'Runs a mail client, an SSH client and a browser app that uses WebSocket.' },
      { id: 'mta', kind: 'server', x: 270, y: 90, label: 'Alice’s mail server', sub: 'smtp.a-mail.net', info: 'Accepts mail from its own users on port 587 and relays it to other domains on port 25.' },
      { id: 'dns', kind: 'dns', x: 270, y: 340, label: 'DNS resolver', info: 'Answers the MX lookup: which server accepts mail for example.org?' },
      { id: 'mx', kind: 'server', x: 500, y: 90, label: 'Bob’s mail server', sub: 'mx.example.org', info: 'Listed in the MX record for example.org. Stores mail in Bob’s mailbox.' },
      { id: 'bob', kind: 'phone', x: 700, y: 90, label: 'Bob’s phone', sub: 'IMAP client', info: 'Reads mail with IMAP over TLS on port 993.' },
      { id: 'api', kind: 'server', x: 700, y: 215, label: 'App server', sub: 'wss:// · gRPC', info: 'Serves a chat app over WebSocket and talks to other services over gRPC.' },
      { id: 'srv', kind: 'server', x: 500, y: 340, label: 'Linux server', sub: 'sshd :22', info: 'A remote machine Alice administers over SSH and copies files to with SFTP.' },
    ],
    links: [
      { from: 'pc', to: 'mta', label: '587' },
      { from: 'mta', to: 'dns', dashed: true },
      { from: 'mta', to: 'mx', label: '25' },
      { from: 'mx', to: 'bob', label: '993' },
      { from: 'pc', to: 'srv', label: '22' },
      { from: 'pc', to: 'api', label: '443' },
    ],
  },
  steps: [
    {
      label: 'Beyond web',
      tag: 'problem',
      title: 'One network, many conversations',
      body:
        'The web isn’t the only thing your laptop does online. It sends email, controls faraway computers, copies files and keeps live chats open. Each job has its own **protocol** (a set of rules for talking). Each usually has its own **port** (door number) too. They all travel on the same Internet roads you’ve already learned about.',
      analogy: 'Think of a town. The post office, the bank and the radio station all use the same streets, but each has its own building and its own rules.',
      deeper:
        'HTTP is the most visible application protocol, but your laptop speaks many others every day: it sends mail, opens remote shells, copies files and keeps live chat sockets open.\n\nEach protocol defines its own message format and usually a **well-known port**. They all ride on the same TCP/IP plumbing you have already learned.',
      scene: {
        active: ['pc'],
        notes: [{ at: 'pc', text: 'mail · ssh · files\n· real-time', pos: 'bottom' }],
      },
    },
    {
      label: 'SMTP send',
      tag: 'technique',
      title: 'Sending mail: SMTP',
      body:
        'When Alice clicks Send, her mail app connects to her email company’s server on port **587**. It locks the connection with encryption and logs in. Then it speaks **SMTP**, the language for sending mail: who it’s from, who it’s to, then the message itself. SMTP only **sends** mail. It never reads a mailbox.',
      analogy: 'It’s like Alice taking a letter to her local post office counter. That counter only accepts letters. It never hands out mail.',
      deeper:
        'When Alice clicks Send, her mail app connects to her provider’s server on **port 587** (submission), upgrades to TLS with `STARTTLS`, logs in, and speaks **SMTP**: `MAIL FROM`, `RCPT TO`, `DATA`, then the message.\n\nSMTP is only for **pushing** mail toward its destination. It never reads a mailbox.',
      scene: {
        active: ['pc', 'mta'],
        hot: ['pc-mta'],
        packets: [{ path: ['pc', 'mta'], label: 'SMTP :587 to bob@', tone: 'req' }],
      },
    },
    {
      label: 'MX lookup',
      tag: 'concept',
      title: 'Where does Bob’s mail go?',
      body:
        'Alice’s mail server needs to find Bob’s mail server. It asks **DNS** for the **MX record** of `example.org`. The MX record says which server accepts mail for that name. A lower number means “try me first”, and backups get higher numbers. That’s why a broken MX record stops email, even when the website still works.',
      analogy: 'The post office looks up Bob’s town in a big directory to find which sorting office handles mail there.',
      deeper:
        'Alice’s server needs to find Bob’s server. It asks DNS for the **MX record** of `example.org`: `10 mx.example.org.` (lower number = higher priority, with backups at 20, 30…).\n\nThen it resolves `mx.example.org` to an IP with an ordinary A/AAAA lookup. This is why a broken MX record means “email stopped working” even though the website is fine.',
      callout: { kind: 'tip', text: 'Run `dig example.org MX +short` or `nslookup -type=mx example.org` to see where a name’s email goes.' },
      scene: {
        active: ['mta', 'dns'],
        hot: ['mta-dns'],
        packets: [
          { path: ['mta', 'dns'], label: 'MX example.org?', tone: 'req' },
          { path: ['dns', 'mta'], label: '10 mx.example.org', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: 'SMTP relay',
      tag: 'technique',
      title: 'Server to server on port 25',
      body:
        'Alice’s server hands the email to Bob’s server, using SMTP on port **25**. Bob’s server checks that the email is genuine:\n\n- **SPF**: is this server allowed to send for Alice’s domain?\n- **DKIM**: does the email’s secret signature check out?\n- **DMARC**: what to do if a check fails.\n\nFail, and the email lands in spam or gets refused.',
      analogy: 'Bob’s sorting office checks the stamp and the sender’s seal before accepting the letter. Fake-looking letters go in the junk pile.',
      deeper:
        'Alice’s server delivers the message to `mx.example.org` over SMTP on **port 25**, ideally with STARTTLS. Bob’s server checks that the sender is legitimate:\n\n- **SPF** (TXT record): is this IP allowed to send for a-mail.net?\n- **DKIM**: does the cryptographic signature match the sender’s published key?\n- **DMARC**: what to do if those checks fail.\n\nFail them and the message lands in spam, or is rejected.',
      scene: {
        active: ['mta', 'mx'],
        hot: ['mta-mx'],
        packets: [{ path: ['mta', 'mx'], label: 'SMTP :25', tone: 'data' }],
        notes: [{ at: 'mx', text: 'SPF ✓ DKIM ✓\nDMARC ✓', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'IMAP/POP3',
      tag: 'concept',
      title: 'Reading mail: IMAP or POP3',
      body:
        'Bob’s phone **collects** his mail from his server. **IMAP** (port 993) keeps mail on the server and keeps every device in sync: folders, read marks, drafts. It’s what most people use today. **POP3** (port 995) downloads mail and usually deletes it from the server. So one email uses two protocols: SMTP to send, IMAP or POP3 to read.',
      analogy: 'IMAP is like a PO box you can check from any branch, and the letters stay there. POP3 is like taking the letters home, so the box is empty when you check from somewhere else.',
      deeper:
        'Bob’s phone **pulls** mail from his server:\n\n- **IMAP** (port 993 with TLS) keeps mail on the server and syncs folders, read flags and drafts across all devices. It is the default today.\n- **POP3** (port 995) downloads messages and usually deletes them from the server. That is simple, but painful with several devices.\n\nSo one email uses two different protocols: SMTP to send, IMAP or POP3 to read.',
      scene: {
        active: ['mx', 'bob'],
        dim: ['mta', 'dns'],
        hot: ['mx-bob'],
        packets: [
          { path: ['bob', 'mx'], label: 'IMAP FETCH', tone: 'req' },
          { path: ['mx', 'bob'], label: 'message from Alice', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: 'SSH',
      tag: 'technique',
      title: 'SSH: a locked line to another computer',
      body:
        '**SSH** (port 22) lets Alice type commands on a faraway computer through an encrypted line. The first time, it shows the server’s **fingerprint** (a unique ID) and saves it. If that ever changes, SSH warns her loudly. Logging in with a **key pair** (a matching digital lock and key) is safer than a password. SSH can also tunnel safely to private services.',
      analogy: 'It’s like a locked tunnel straight into a building’s control room. Only someone with the right key can get in.',
      deeper:
        '**SSH** on port 22 gives Alice an encrypted terminal on the server: `ssh alice@203.0.113.50`. On first connect it shows the server’s **host key fingerprint**; accept it and it is stored in `~/.ssh/known_hosts`, so any later change triggers a loud warning.\n\nUse **key pairs** (`ssh-keygen -t ed25519`) instead of passwords. SSH also does port forwarding (`ssh -L 5432:localhost:5432 server`) to reach a private database safely.',
      callout: { kind: 'warn', text: 'If SSH warns that the server’s ID has changed, the server may just have been rebuilt, or someone may be listening in. Check before you accept.' },
      scene: {
        active: ['pc', 'srv'],
        dim: ['mta', 'mx', 'bob', 'dns'],
        hot: ['pc-srv'],
        packets: [
          { path: ['pc', 'srv'], label: '🔒 SSH :22', tone: 'ctrl' },
          { path: ['srv', 'pc'], label: '🔒 shell output', tone: 'res', delay: 1.2 },
        ],
      },
    },
    {
      label: 'FTP vs SFTP',
      tag: 'tradeoff',
      title: 'FTP is unsafe; use SFTP',
      body:
        '**FTP** is a very old way to copy files, from 1971. It sends your username, password and files as **plain text** that anyone on the way can read. It also needs a second connection, which confuses firewalls. **SFTP** is a different protocol that runs inside SSH, with one locked connection and the same keys. Use `sftp`, `scp` or `rsync` instead.',
      analogy: 'FTP is like mailing your house key on a postcard. SFTP sends it through the locked tunnel instead.',
      deeper:
        '**FTP** (1971) sends usernames, passwords and files **unencrypted** on port 21, and opens a *second* connection for data, which is a headache for firewalls and NAT.\n\n**SFTP** is a different protocol that runs *inside SSH* on port 22: one encrypted connection, the same keys you already use. Use `sftp`, `scp` or `rsync -e ssh`. (FTPS, which is FTP plus TLS, exists but keeps the two-connection mess.)',
      scene: {
        active: ['pc', 'srv'],
        dim: ['mta', 'mx', 'bob', 'dns'],
        packets: [
          { path: ['pc', 'srv'], label: '🔒 SFTP put report.csv', tone: 'data' },
        ],
        notes: [{ at: 'srv', text: 'FTP :21 → disabled\n(plaintext creds)', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'WebSocket',
      tag: 'technique',
      title: 'WebSocket: a two-way live line',
      body:
        'With HTTP, the server can only answer. It can never speak first. But chat apps and live games need the server to **push** news right away. A **WebSocket** starts as a normal web request that says “let’s upgrade.” The server agrees, and the same connection becomes a two-way line. Now either side can talk anytime.',
      analogy: 'Normal HTTP is like sending letters and waiting for replies. A WebSocket is like switching to walkie-talkies, so either person can talk whenever they like.',
      deeper:
        'HTTP is request/response: the server can’t speak first. Chat, live dashboards and multiplayer games need the server to **push**.\n\nA **WebSocket** starts as an HTTP request with `Upgrade: websocket`. The server answers **101 Switching Protocols**, and the same TCP connection becomes a full-duplex message channel (`wss://` = over TLS, port 443). Either side can now send messages at any time.',
      scene: {
        active: ['pc', 'api'],
        dim: ['mta', 'mx', 'bob', 'dns', 'srv'],
        hot: ['pc-api'],
        packets: [
          { path: ['pc', 'api'], label: 'GET Upgrade: websocket', tone: 'req' },
          { path: ['api', 'pc'], label: '101 Switching', tone: 'ctrl', delay: 1.2 },
          { path: ['api', 'pc'], label: 'push: new message', tone: 'data', delay: 2.6 },
        ],
      },
    },
    {
      label: 'gRPC',
      tag: 'concept',
      title: 'gRPC: servers calling servers',
      body:
        'Inside big apps, servers call each other thousands of times a second. **gRPC** makes this fast. You describe the calls in a file, and messages are packed into a tiny **binary** form (computer-friendly, not human-readable). It runs over **HTTP/2**. A programmer writes `cart.AddItem()`, just like calling a normal function, and gRPC handles the network.',
      analogy: 'It’s like offices in a big company using a speedy internal mail system with standard forms, instead of writing long letters to each other.',
      deeper:
        'Inside a backend, services call each other thousands of times per second. **gRPC** defines methods in a `.proto` file, encodes messages in compact binary **Protocol Buffers** and runs over **HTTP/2**, with streaming in both directions.\n\nYou call `cart.AddItem(req)` like a local function and generated code handles the network. It is popular for microservices; browsers usually stick to JSON over HTTP or WebSocket.',
      scene: {
        active: ['api'],
        dim: ['mta', 'mx', 'bob', 'dns', 'srv'],
        packets: [{ path: ['pc', 'api'], label: 'gRPC AddItem (h2)', tone: 'req' }],
        notes: [{ at: 'api', text: 'protobuf over\nHTTP/2 streams', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Email: **SMTP** sends, **MX** finds the right server, **IMAP**/**POP3** read.\n- **SSH** (port 22): a locked line to another computer.\n- Use **SFTP**, not plain-text **FTP**.\n- **WebSocket**: a two-way live line, started from HTTP.\n- **gRPC**: fast calls between servers over HTTP/2.',
      deeper:
        '- Email: **SMTP** to send (587 client, 25 server-to-server), **MX** record to find the destination, **IMAP**/**POP3** to read.\n- **SSH** (22): encrypted shell, keys, tunnels. **SFTP** replaces plaintext **FTP**.\n- **WebSocket**: HTTP upgrade to a two-way channel.\n- **gRPC**: protobuf over HTTP/2 for services.\n\nTry it: `ssh -v user@host` shows key exchange and authentication step by step.',
      scene: { active: ['pc', 'mta', 'mx', 'bob', 'srv', 'api'] },
    },
  ],
  devNotes: [
    'Don’t run your own mail sending from app servers; use a provider (SES, SendGrid, Postmark) and publish SPF, DKIM and DMARC records for your domain.',
    'Cloud providers often block outbound port 25 by default; send via 587 with authentication to a relay.',
    'Put SSH config in `~/.ssh/config` (`Host`, `User`, `IdentityFile`, `ProxyJump bastion`) and use `ssh -L` tunnels instead of exposing databases.',
    'WebSockets are long-lived: configure proxy/load balancer idle timeouts, send ping/pong heartbeats and design for reconnects.',
  ],
  interview: [
    {
      q: 'Walk through how an email gets from alice@a-mail.net to bob@example.org.',
      a: 'Alice’s client submits the message over SMTP (port 587, TLS, authenticated) to her provider. That server looks up the **MX record** for example.org, resolves it, and relays the message via SMTP on port 25 to Bob’s server, which checks SPF/DKIM/DMARC and stores it. Bob’s client then retrieves it with IMAP (993) or POP3 (995).',
    },
    {
      q: 'What is the difference between SFTP and FTPS?',
      a: '**SFTP** is the SSH File Transfer Protocol: a completely different protocol running inside an SSH session on port 22, with one encrypted connection. **FTPS** is classic FTP wrapped in TLS; it keeps FTP’s separate control and data connections, which complicates firewalls and NAT. Most teams choose SFTP.',
    },
    {
      q: 'When would you choose WebSocket over plain HTTP polling?',
      a: 'When the server must push updates with low latency or frequently: chat, live prices, collaborative editing, games. Polling wastes requests and adds delay up to the poll interval. For one-way server-to-client streams, Server-Sent Events (SSE) over plain HTTP is simpler. WebSockets need sticky long-lived connections and heartbeat handling.',
    },
  ],
  pitfalls: [
    'Thinking SMTP is used to read mail. It only sends; reading uses IMAP or POP3.',
    'Confusing SFTP with “FTP over SSL”. They are unrelated protocols.',
    'Exposing SSH with password login to the Internet; bots try millions of passwords a day. Use keys and disable `PasswordAuthentication`.',
  ],
};

const chapter: Chapter = {
  id: 'application',
  num: 6,
  title: 'Application Layer',
  blurb: 'The protocols your apps actually speak: DHCP and DNS to get online, HTTP from 1.1 to 3, and email, SSH and friends.',
  lessons: [dhcp, dns, httpBasics, httpVersions, otherProtocols],
  quiz: [
    {
      q: 'Why are the DHCP Discover and Request messages sent as broadcasts?',
      options: [
        'Broadcasts are faster than unicast on Wi-Fi',
        'The client has no IP yet and doesn’t know the server’s address',
        'DHCP servers only listen on the broadcast address for security',
        'Routers require broadcasts to apply DHCP snooping',
      ],
      answer: 1,
      explain: 'A new client has no address and no idea where the server is, so it must broadcast. Request is also broadcast so other offering servers release their reservations.',
    },
    {
      q: 'A user’s laptop shows the address 169.254.80.12 and can’t reach the Internet. What is the most likely cause?',
      options: [
        'The DNS server is returning wrong answers',
        'The default gateway has the wrong MAC address',
        'The laptop sent DHCP Discovers but no server replied',
        'The laptop is using IPv6 instead of IPv4',
      ],
      answer: 2,
      explain: '169.254.0.0/16 is the APIPA link-local fallback a client self-assigns when no DHCP server answers.',
    },
    {
      q: 'In a normal DNS lookup, which server returns the final A record for shop.example.com?',
      options: [
        'The root server',
        'The .com TLD server',
        'Your laptop’s stub resolver',
        'The authoritative name server for example.com',
      ],
      answer: 3,
      explain: 'Root and TLD servers only give referrals. The authoritative server for the zone holds the actual record; the recursive resolver fetches and caches it.',
    },
    {
      q: 'You moved your site to a new IP 2 hours ago. Most users see the new site, but some still hit the old server. The record’s TTL was 86400. What explains this?',
      options: [
        'Resolvers are still serving the cached old record until its 24 h TTL expires',
        'The root servers have not yet received your update',
        'DNS changes are pushed to ISPs in batches every 6 hours',
        'The users have IPv6 enabled',
      ],
      answer: 0,
      explain: '“Propagation” is cache expiry: resolvers keep records for their TTL. Lower the TTL in advance of planned changes.',
    },
    {
      q: 'Your API returns 502 Bad Gateway through the load balancer, but calling the app directly works sometimes. Where should you look first?',
      options: [
        'The client’s request headers',
        'The upstream app behind the proxy: crashes, wrong port, or health',
        'The client’s DNS cache',
        'The browser’s cookie settings',
      ],
      answer: 1,
      explain: 'A 502 is generated by a proxy that got an invalid or no response from the upstream, so the problem is behind the proxy, not in the client request.',
    },
    {
      q: 'Over a lossy mobile link, why can HTTP/3 outperform HTTP/2?',
      options: [
        'HTTP/3 compresses images better',
        'HTTP/3 sends fewer headers because it has no cookies',
        'QUIC recovers loss per stream, so one lost packet doesn’t stall all other streams',
        'HTTP/3 uses TCP Fast Open by default',
      ],
      answer: 2,
      explain: 'HTTP/2 multiplexes over one TCP byte stream, so any loss blocks every stream. QUIC orders data per stream, removing transport-level head-of-line blocking.',
    },
    {
      q: 'Which pair of protocols is used to send an email and then read it on a phone that syncs across devices?',
      options: [
        'POP3 to send, SMTP to read',
        'IMAP to send, POP3 to read',
        'FTP to send, IMAP to read',
        'SMTP to send, IMAP to read',
      ],
      answer: 3,
      explain: 'SMTP pushes mail between clients and servers; IMAP keeps mail on the server and syncs state across devices.',
    },
  ],
  terms: {
    APIPA: { full: 'Automatic Private IP Addressing', desc: 'Self-assigned 169.254.x.x link-local address used when no DHCP server answers.' },
    AAAA: { full: 'IPv6 address record', desc: 'A DNS record that maps a name to an IPv6 address.' },
    TXT: { full: 'Text record', desc: 'A DNS record holding free text, used for SPF, DKIM and domain verification.' },
    DoT: { full: 'DNS over TLS', desc: 'Encrypted DNS using TLS on port 853.' },
    REST: { full: 'Representational State Transfer', desc: 'An API style where URLs name resources and HTTP methods are the actions.' },
    HPACK: { full: 'HTTP/2 header compression', desc: 'Compresses headers with static/dynamic tables so repeated headers are sent as small indexes.' },
    QPACK: { full: 'HTTP/3 header compression', desc: 'HPACK’s successor for HTTP/3, designed to tolerate out-of-order delivery.' },
    SPF: { full: 'Sender Policy Framework', desc: 'A DNS TXT record listing which servers may send mail for a domain.' },
    DKIM: { full: 'DomainKeys Identified Mail', desc: 'Cryptographic signature on outgoing mail, verified with a public key in DNS.' },
    DMARC: { full: 'Domain-based Message Authentication, Reporting and Conformance', desc: 'DNS policy telling receivers what to do when SPF/DKIM checks fail.' },
    JWT: { full: 'JSON Web Token', desc: 'A signed, self-contained token often used to carry identity in HTTP requests.' },
    CSS: { full: 'Cascading Style Sheets', desc: 'The language that styles web pages.' },
    JS: { full: 'JavaScript', desc: 'The programming language that runs in web browsers (and Node.js).' },
    JVM: { full: 'Java Virtual Machine', desc: 'The runtime that executes Java and other JVM-language programs.' },
    FTPS: { full: 'FTP Secure', desc: 'Classic FTP wrapped in TLS; keeps FTP’s separate control and data connections.' },
    STARTTLS: { full: 'Start TLS command', desc: 'Upgrades a plaintext protocol connection (SMTP, IMAP) to TLS in place.' },
    SES: { full: 'Simple Email Service', desc: 'Amazon’s managed email-sending service.' },
    PC: { full: 'Personal Computer', desc: 'A desktop or laptop computer.' },
    ID: { full: 'Identifier', desc: 'A value that uniquely names something, such as a session or stream.' },
  },
};

export default chapter;
