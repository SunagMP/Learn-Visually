import type { Chapter, Lesson, StackVisual } from './types';

/* Shared 7-layer OSI stack (top = Application). */
const OSI_LAYERS: StackVisual['layers'] = [
  { name: 'Application', sub: 'HTTP, DNS, SMTP, SSH', pdu: 'Data', tone: 'ctrl', info: 'Network services that applications use directly: web requests, name lookups, email. Not the app itself, but the protocols it speaks.' },
  { name: 'Presentation', sub: 'encoding, encryption, compression', pdu: 'Data', tone: 'req', info: 'How data is represented: character sets (UTF-8), formats (JSON, JPEG), compression and encryption.' },
  { name: 'Session', sub: 'open, manage, close dialogs', pdu: 'Data', tone: 'ok', info: 'Sets up and tears down long-running conversations, with checkpoints and recovery. Mostly folded into apps and TLS today.' },
  { name: 'Transport', sub: 'TCP, UDP: ports, reliability', pdu: 'Segment', tone: 'res', info: 'End-to-end delivery between processes: port numbers, ordering, retransmission and flow control (TCP), or plain datagrams (UDP).' },
  { name: 'Network', sub: 'IP: addressing, routing', pdu: 'Packet', tone: 'data', info: 'Moves packets between networks using IP addresses. Routers work here.' },
  { name: 'Data Link', sub: 'Ethernet, Wi-Fi: MAC addresses', pdu: 'Frame', tone: 'bad', info: 'Delivers frames across one link or LAN using MAC addresses, and detects corrupted frames. Switches work here.' },
  { name: 'Physical', sub: 'cables, radio, light, voltages', pdu: 'Bits', tone: 'ctrl', info: 'Turns bits into signals: voltages on copper, light pulses in fiber, radio waves for Wi-Fi. Cables, hubs and repeaters live here.' },
];

/* ───────────────────────── Lesson: The OSI model (stack + info) ───────────────────────── */
const osiModel: Lesson = {
  id: 'osi-model',
  title: 'The OSI Model',
  minutes: 11,
  level: 'Beginner',
  summary: 'Seven layers, each with one job, that give everyone the same words for talking about networks.',
  bigIdea: 'The OSI model is like a team of post office workers: each one does a single job on your letter, then hands it to the next.',
  learn: [
    'Why networking is split into layers',
    'What each of the 7 OSI layers does',
    'What the chunk of data is called at each layer (its PDU)',
    'Which devices work at which layer',
    'A fun way to remember the order',
  ],
  visual: { type: 'stack', layers: OSI_LAYERS },
  steps: [
    {
      label: 'Complexity',
      tag: 'problem',
      title: 'Too many jobs for one program',
      body:
        'Sending a web page takes lots of jobs. Turn bits into signals. Find the next stop. Cross whole continents. Fix lost pieces. Keep secrets safe. Format the request. If one giant program did everything, every new cable or app would mean rewriting it all. So networking is split into **layers**. Each layer does one job and relies on the layer below.',
      analogy: 'Sending a present abroad needs many people. You wrap it, a clerk weighs it, sorters sort it and drivers drive it. Nobody does every job alone.',
      deeper:
        'Sending a web page involves a lot: turning bits into light, finding the next hop, routing across continents, recovering lost data, encrypting, and formatting the request.\n\nIf one giant program did all of it, every new cable type or app would mean rewriting everything. Instead, networking is split into **layers**, each solving one problem and relying on the layer below.',
      scene: {},
    },
    {
      label: 'Layers',
      tag: 'concept',
      title: 'Stacking the jobs in layers',
      body:
        'The **OSI** model splits networking into **7 layers**. Each layer helps the one **above** it. It uses help from the one **below** it. And it “talks” to the **same layer** on the other computer, using shared rules called a **protocol**. Nobody needs to know everyone else’s job. Tap a layer in the picture to learn more.',
      analogy: 'Think of the post office team. You write the letter, the clerk stamps it, the sorter sorts it and the driver drives it. Each worker trusts the others to do their part.',
      deeper:
        'The **OSI** reference model, published by ISO in 1984, defines **7 layers**. Each layer:\n\n- offers a service to the layer **above**,\n- uses the service of the layer **below**,\n- and talks to the **same layer** on the other machine using a protocol.\n\nThink of the postal system: you write a letter, the post office handles sorting, trucks handle roads. Nobody needs to know everyone else’s job. Hover or tap a layer for details.',
      callout: { kind: 'key', text: 'You can swap one layer without changing the rest. Websites work the same over Wi-Fi, cables or 5G, because the lower layers hide the difference.' },
      scene: { active: [0, 1, 2, 3, 4, 5, 6], flow: 'down' },
    },
    {
      label: 'L1',
      tag: 'concept',
      title: 'Layer 1, Physical: bits as signals',
      body:
        'The **Physical** layer sends raw **bits** (1s and 0s) as signals. These can be electric pulses in copper wire, flashes of light in glass fiber, or radio waves for Wi-Fi. This layer has no idea what the bits mean. It just moves them. A loose cable or a weak Wi-Fi signal is a Layer 1 problem.',
      analogy: 'Layer 1 is the delivery truck and the road. It moves things from place to place, but never opens or reads them.',
      deeper:
        'The **Physical** layer moves raw **bits** as signals: voltages on copper, pulses of light in fiber, or radio waves for Wi-Fi and 5G. It defines connectors, cable types, frequencies and bit rates.\n\nIt has no idea what the bits mean. Devices here are cables, repeaters and old **hubs**, which just copy signals out of every port. A loose cable or bad Wi-Fi signal is a Layer 1 problem.',
      scene: { active: [6] },
    },
    {
      label: 'L2',
      tag: 'concept',
      title: 'Layer 2, Data Link: the next hop',
      body:
        'The **Data Link** layer groups bits into **frames** (bundles of data). It delivers them one hop at a time, to the next device on the same local network. To do that, it uses **MAC addresses**, the name tag built into every network device. It also adds a check, so damaged frames are spotted and thrown away. A **switch** works at this layer.',
      analogy: 'This is the local mail carrier on your street. They only care about the next door to knock on, not the whole journey.',
      deeper:
        'The **Data Link** layer groups bits into **frames** and delivers them across a single link or LAN, using **MAC addresses** like `3c:22:fb:1a:9e:01`. It adds a checksum (FCS) so corrupted frames are detected and discarded.\n\nEthernet and Wi-Fi live here. **Switches** are Layer 2 devices: they read the destination MAC and send the frame out of only the right port.',
      scene: { active: [5] },
    },
    {
      label: 'L3',
      tag: 'concept',
      title: 'Layer 3, Network: across networks',
      body:
        'The **Network** layer gets **packets** from one network to any other, even across the world. It uses **IP addresses**, like `93.184.216.34`, which work like a full postal address. **Routers** work here. They read the address and pass the packet one step closer. IP tries its best, but it doesn’t promise every packet will arrive.',
      analogy: 'Layer 3 is the sorting office. It reads the city and country on the envelope and sends the letter down the right road.',
      deeper:
        'The **Network** layer gets **packets** from any network to any other, using logical **IP addresses** like `93.184.216.34`. It chooses the path, hop by hop.\n\n**Routers** are Layer 3 devices: they read the destination IP and forward the packet towards it. IP is *best effort*: it does not promise delivery or order. ICMP (used by `ping`) also lives here.',
      callout: { kind: 'tip', text: 'A MAC address says who is next on this local link. An IP address says where the packet is finally going.' },
      scene: { active: [4] },
    },
    {
      label: 'L4',
      tag: 'concept',
      title: 'Layer 4, Transport: the right program',
      body:
        'The **Transport** layer delivers data to the right **program** on a computer, not just the right computer. It uses **port numbers** for that, like 443 for secure websites. There are two main choices. **TCP** numbers every piece, resends lost ones and keeps them in order. **UDP** just sends quickly, with no promises. Firewalls often check this layer.',
      analogy: 'If the IP address is the building’s street address, the port is the apartment number. TCP is like tracked delivery; UDP is like dropping a postcard in the box.',
      deeper:
        'The **Transport** layer delivers data between **programs**, not just machines, using **port numbers** (443 for HTTPS, 53 for DNS).\n\n- **TCP** splits data into **segments**, numbers them, retransmits losses and keeps order: reliable but slower to start.\n- **UDP** sends independent **datagrams** with no guarantees: fast and simple.\n\nFirewalls and Layer 4 load balancers make decisions here based on IPs and ports.',
      scene: { active: [3] },
    },
    {
      label: 'L5–L6',
      tag: 'concept',
      title: 'Layers 5 and 6: Session and Presentation',
      body:
        '- **Session** (Layer 5) starts, manages and ends long conversations between programs.\n- **Presentation** (Layer 6) decides how data looks: which letters and symbols, which file format, and whether it is squeezed smaller (compressed) or scrambled for secrecy (encrypted).\n\nIn real life these two are rarely separate. Usually the app, or its security helper, does these jobs.',
      analogy: 'Session is like keeping track of a long pen-pal friendship. Presentation is like choosing the language and handwriting, or writing in secret code.',
      deeper:
        '- **Session** (L5) opens, manages and closes long-running dialogs between applications, with checkpoints to resume.\n- **Presentation** (L6) handles how data is **represented**: character encoding (UTF-8), formats (JSON, JPEG), compression and encryption.\n\nIn practice these rarely exist as separate protocols. TLS, for example, does session and presentation-style work and is usually just called “between L4 and L7”.',
      callout: { kind: 'warn', text: 'Don’t worry if some protocols don’t fit neatly into Layer 5 or 6. Even experts argue about it. The model is a guide, not a law.' },
      scene: { active: [1, 2] },
    },
    {
      label: 'L7',
      tag: 'concept',
      title: 'Layer 7, Application: what apps speak',
      body:
        'The **Application** layer holds the rules programs use directly. **HTTP** fetches web pages. **DNS** turns names like example.com into addresses. **SMTP** sends email. Careful: this layer isn’t your browser itself. It’s the *language* your browser speaks. Some smart helper boxes, like web proxies, can read messages at this layer.',
      analogy: 'Layer 7 is the words in your letter. The post office carries it, but you and your friend decide what it says.',
      deeper:
        'The **Application** layer holds the protocols programs use directly: **HTTP** for the web, **DNS** for names, **SMTP** for email, **SSH** for remote shells.\n\nNote: it is not Chrome or your Node app itself; it is the protocol they speak. Layer 7 devices such as reverse proxies, WAFs and API gateways can read URLs, headers and cookies.',
      scene: { active: [0] },
    },
    {
      label: 'Mnemonic',
      tag: 'technique',
      title: 'Remembering the order',
      body:
        'From the bottom up, the layers are **P**hysical, **D**ata Link, **N**etwork, **T**ransport, **S**ession, **P**resentation and **A**pplication.\n\n*“Please Do Not Throw Sausage Pizza Away.”*\n\nThe chunk of data gets a new name as you go up: **bits → frames → packets → segments → data**. Devices line up too: hub (L1), switch (L2), router (L3).',
      analogy: 'Picture the post office team standing in a line, from the truck driver at the bottom to the letter writer at the top.',
      deeper:
        'From the bottom up: **P**hysical, **D**ata Link, **N**etwork, **T**ransport, **S**ession, **P**resentation, **A**pplication.\n\n*“Please Do Not Throw Sausage Pizza Away.”*\n\nThe data unit (PDU) changes name as you go up: **bits → frames → packets → segments → data**. Devices map the same way: hub (L1), switch (L2), router (L3), L4 load balancer, L7 proxy.',
      callout: { kind: 'tip', text: 'Going from top to bottom instead? Try “All People Seem To Need Data Processing”.' },
      scene: { active: [6, 5, 4, 3], flow: 'up' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Networking is split into **7 layers**, each with one job.\n- **L1** moves bits, **L2** delivers frames to the next hop, **L3** routes packets using IP addresses.\n- **L4** finds the right program using ports. **L5–L6** handle conversations and formats. **L7** is what apps speak.\n- Hub = L1, switch = L2, router = L3.\n- Remember: *Please Do Not Throw Sausage Pizza Away*.',
      deeper:
        '- Layers split networking into independent jobs; each serves the one above.\n- **L1** bits, **L2** frames and MACs, **L3** packets and IPs, **L4** segments and ports, **L5–L6** sessions and formats, **L7** application protocols.\n- Devices: hub L1, switch L2, router L3.\n- Remember the order with *Please Do Not Throw Sausage Pizza Away*.\n\nNext: the TCP/IP model the Internet actually runs on.',
      scene: { active: [0, 1, 2, 3, 4, 5, 6] },
    },
  ],
  devNotes: [
    'Debug bottom-up: link up? (`ip link` / `ipconfig`) → IP and route OK? (`ping`, `tracert`) → port reachable? (`Test-NetConnection host -Port 443` or `nc -vz host 443`) → app protocol OK? (`curl -v`).',
    'Know which layer your tools see: Wireshark shows every layer; browser DevTools only shows L7 (and timing hints about L4/TLS).',
    'Error messages hint at the layer: “no route to host” is L3, “connection refused” is L4, “502 Bad Gateway” is L7.',
    'Most application code lives at L7 and uses L4 through the socket API; the OS and NIC handle L1–L3 for you.',
  ],
  interview: [
    {
      q: 'Name the seven OSI layers and the job of each.',
      a: 'From the bottom: **Physical** (bits as signals), **Data Link** (frames across one link, MAC addresses), **Network** (packets across networks, IP and routing), **Transport** (process-to-process delivery with ports, TCP/UDP), **Session** (managing dialogs), **Presentation** (encoding, compression, encryption) and **Application** (protocols like HTTP and DNS that programs use).',
    },
    {
      q: 'At which layers do a hub, a switch and a router operate?',
      a: 'A **hub** works at Layer 1: it repeats electrical signals out of every port without understanding them. A **switch** works at Layer 2: it learns MAC addresses and forwards frames only to the right port. A **router** works at Layer 3: it reads destination IP addresses and forwards packets between different networks.',
    },
    {
      q: 'What is a PDU, and what is it called at layers 2, 3 and 4?',
      a: 'A **protocol data unit** is the chunk of data a layer works with, its header plus the payload from above. At Layer 2 it is a **frame**, at Layer 3 a **packet**, and at Layer 4 a **segment** for TCP or a **datagram** for UDP. Layer 1 deals in bits and the upper layers simply call it data or a message.',
    },
  ],
  pitfalls: [
    'Thinking the Internet runs “on OSI”. It runs on TCP/IP; OSI is the shared vocabulary used to describe it.',
    'Believing the Application layer is the application itself. Layer 7 is the protocol (HTTP, DNS), not the browser or your service.',
    'Trying to force every protocol into exactly one layer. TLS, ARP and QUIC all straddle layer boundaries.',
  ],
};

/* ───────────────────────── Lesson: The TCP/IP model (stack + compare) ───────────────────────── */
const tcpIpModel: Lesson = {
  id: 'tcp-ip-model',
  title: 'The TCP/IP Model',
  minutes: 10,
  level: 'Beginner',
  summary: 'The four-layer model the Internet really uses, and how it lines up with the seven OSI layers.',
  bigIdea: 'If OSI is a seven-desk post office drawn in a textbook, TCP/IP is the real post office down the road, where some desks do two or three jobs.',
  learn: [
    'The 4 layers of the TCP/IP model (and the popular 5-layer version)',
    'How the TCP/IP layers line up with the 7 OSI layers',
    'Where real protocols like HTTP, TLS, IP and Ethernet fit',
    'Why engineers still say “L4” and “L7” every day',
  ],
  visual: {
    type: 'stack',
    layers: OSI_LAYERS,
    compare: {
      title: 'TCP/IP model',
      leftTitle: 'OSI model',
      layers: [
        { name: 'Application', spans: 3, tone: 'ctrl' },
        { name: 'Transport', spans: 1, tone: 'res' },
        { name: 'Internet', spans: 1, tone: 'data' },
        { name: 'Link', spans: 2, tone: 'bad' },
      ],
    },
  },
  steps: [
    {
      label: 'Two models',
      tag: 'problem',
      title: 'OSI is the plan, TCP/IP is the real thing',
      body:
        'In the 1970s and 80s, experts designed the OSI model and its own set of rules. But another set of rules, **TCP/IP**, was already working, free, and built into lots of computers. TCP/IP won. Every device on the Internet uses it today. OSI’s rules faded away, but its 7-layer names are still used to talk about networks.',
      analogy: 'It’s like a perfect post office drawn in a textbook, and a real post office that was already open down the road. Everyone uses the real one, but they still borrow the textbook’s words.',
      deeper:
        'The OSI model was designed by committee in the late 1970s and 80s, with its own full set of protocols. Meanwhile the TCP/IP protocols, built for the ARPANET, were already running, free, and shipping in Unix.\n\nTCP/IP won. Every device on the Internet today runs the **TCP/IP stack**. OSI’s protocols faded, but its 7-layer vocabulary stuck around.',
      scene: {},
    },
    {
      label: '4 layers',
      tag: 'concept',
      title: 'The four TCP/IP layers',
      body:
        'The TCP/IP model has just **four** layers:\n\n- **Application**: web pages, names and email (HTTP, DNS, SMTP).\n- **Transport**: getting data to the right program (TCP, UDP).\n- **Internet**: addresses and routes across networks (IP).\n- **Link**: one hop over a cable or Wi-Fi (Ethernet).\n\nIt’s simpler because it describes what was really built.',
      analogy: 'The real post office has four desks instead of seven. Some desks simply do a couple of jobs each.',
      deeper:
        'The TCP/IP model (described in RFC 1122) uses just **four** layers:\n\n- **Application**: HTTP, DNS, SMTP, SSH.\n- **Transport**: TCP, UDP.\n- **Internet**: IP, ICMP.\n- **Link**: whatever carries packets across one hop, such as Ethernet or Wi-Fi.\n\nIt is simpler because it describes what was actually built, rather than an ideal design.',
      callout: { kind: 'key', text: 'TCP/IP squeezes OSI’s top three layers into one Application layer, and its bottom two into one Link layer.' },
      scene: { showCompare: true },
    },
    {
      label: 'Link',
      tag: 'concept',
      title: 'Link = OSI Physical + Data Link',
      body:
        'TCP/IP’s **Link** layer covers OSI Layers 1 and 2 together. Its designers kept it open on purpose. IP should work over *anything* that can carry data: Ethernet cables, Wi-Fi, 5G phone signals, even satellites. That’s why the Internet still works with every new kind of cable or radio invented since the 1970s.',
      analogy: 'The post office doesn’t care if a letter goes by van, bike or plane. Any vehicle will do, as long as it gets there.',
      deeper:
        'TCP/IP’s **Link** layer covers both OSI L1 and L2. The TCP/IP designers deliberately left it open: IP should run over *anything* that can carry packets, from Ethernet and Wi-Fi to 5G, satellite or fiber.\n\nThat flexibility is why the Internet survived every new kind of cable and radio invented since the 1970s.',
      scene: { showCompare: true, active: [5, 6] },
    },
    {
      label: 'Internet',
      tag: 'concept',
      title: 'Internet layer = OSI Network',
      body:
        'The **Internet** layer is **IP**: addresses, and choosing routes from network to network. It also includes **ICMP**, which sends error messages and powers `ping`. It matches OSI Layer 3 exactly. People call it the “narrow waist” of the Internet. There are many cable types below and many apps above, but everyone agrees on IP in the middle.',
      analogy: 'Every letter in the world uses the same address format, whether it travels by bike or plane, and whatever is written inside.',
      deeper:
        'The **Internet** layer is IP: IPv4 and IPv6 addresses, routing and forwarding, plus ICMP for errors and `ping`. It maps one-to-one onto OSI Layer 3.\n\nThis is the “narrow waist” of the Internet: many link types below, many applications above, but everyone agrees on **IP** in the middle.',
      callout: { kind: 'tip', text: 'Picture an hourglass. Lots of apps at the top, lots of cable and radio types at the bottom, and IP as the thin neck in the middle.' },
      scene: { showCompare: true, active: [4] },
    },
    {
      label: 'Transport',
      tag: 'concept',
      title: 'Transport = OSI Transport',
      body:
        'The **Transport** layer is the same in both models. **TCP** delivers data reliably and in order. **UDP** sends quick little messages with no promises. **Ports** (numbers that pick the right program) live here too. Only the two computers at each end use this layer. Routers in the middle usually ignore it, though firewalls sometimes peek at the ports.',
      analogy: 'Only you and your friend check the apartment number and open the parcel. The sorting offices in between just read the street address.',
      deeper:
        'The **Transport** layer is the same in both models: **TCP** for reliable ordered byte streams and **UDP** for lightweight datagrams. Ports live here.\n\nIt runs only on the two end hosts. Routers in the middle normally do not look at it, although firewalls, NAT devices and load balancers often peek at ports.',
      scene: { showCompare: true, active: [3] },
    },
    {
      label: 'Application',
      tag: 'concept',
      title: 'Application = OSI layers 5, 6 and 7',
      body:
        'TCP/IP squeezes OSI Layers 5, 6 and 7 into one **Application** layer. Keeping a conversation going, and choosing the data format, simply become the app’s own job. For example, websites remember you with **cookies** (small notes your browser keeps). They also say how a message is packed using a simple label. No extra protocols are needed.',
      analogy: 'At the real post office, you choose your own language, paper and envelope. There isn’t a separate desk for each of those jobs.',
      deeper:
        'TCP/IP folds OSI layers 5, 6 and 7 into one **Application** layer. Session handling and data formats are simply the application’s job.\n\nSo HTTP handles its own sessions with cookies, JSON is just the body format, and compression is a header like `Content-Encoding: gzip`. No separate protocol is needed for each.',
      scene: { showCompare: true, active: [0, 1, 2] },
    },
    {
      label: '5 layers',
      tag: 'concept',
      title: 'The 5-layer mix',
      body:
        'Many courses, this one too, use a **5-layer** model: Application, Transport, Network, Data Link and Physical. It keeps TCP/IP’s single Application layer. But it splits Link back into **Data Link** and **Physical**. Why? When something breaks, it helps to know if it’s the cable itself or the data on it. It’s the handiest model for everyday use.',
      analogy: 'It’s like the real post office, but with separate desks for the van driver and the person who loads the van, so you know who dropped your parcel.',
      deeper:
        'Many textbooks and courses (this one included) use a **5-layer** model: Application, Transport, Network, Data Link, Physical.\n\nIt keeps TCP/IP’s merged application layer but splits Link back into **Data Link** and **Physical**, because the difference between a frame and a cable matters when you debug. It is the most practical mental model for developers.',
      scene: { active: [0, 3, 4, 5, 6] },
    },
    {
      label: 'Protocols',
      tag: 'example',
      title: 'Where real protocols fit',
      body:
        'Here is where some famous protocols live:\n\n- **HTTP, DNS, SMTP, SSH**: Application.\n- **TLS** (the lock in https): just under the app; it encrypts data for it.\n- **QUIC**: a newer, faster transport built on top of UDP.\n- **TCP, UDP**: Transport. **IP, ICMP**: Internet.\n- **ARP**: links IP addresses to MAC addresses.\n- **Ethernet, Wi-Fi**: Link.',
      analogy: 'Just like every post office worker has a desk, every protocol has a home layer, though a few sit between two desks.',
      deeper:
        '- **HTTP/1.1, HTTP/2, DNS, SMTP, SSH**: Application.\n- **TLS**: between Transport and Application; it encrypts for the app.\n- **QUIC**: a transport built on top of UDP, with TLS 1.3 inside; it carries HTTP/3.\n- **TCP, UDP**: Transport. **IP, ICMP**: Internet.\n- **ARP**: glues IP to Ethernet, between L2 and L3.\n- **Ethernet, Wi-Fi**: Link.',
      callout: { kind: 'warn', text: 'Some protocols, like BGP and DHCP, help run the network but still ride on TCP or UDP like apps do. What a protocol does and which layer it lives in are different things.' },
      scene: { showCompare: true, active: [0, 1, 2, 3] },
    },
    {
      label: 'Vocabulary',
      tag: 'tradeoff',
      title: 'Why everyone says “L4” and “L7”',
      body:
        'Even though the Internet runs TCP/IP, engineers still count layers the OSI way. A **load balancer** is a box that shares traffic between many servers. An **L4** load balancer looks only at addresses and ports. An **L7** load balancer reads the web request itself. So it can send `/api` to one server and `/images` to another.',
      analogy: 'An L4 sorter only reads the address on the envelope. An L7 sorter reads what the letter asks for, then passes it to the right person.',
      deeper:
        'Even though the Internet runs TCP/IP, engineers number layers the OSI way. An **L4 load balancer** (like an AWS NLB) routes by IP and port without reading the traffic. An **L7 load balancer** (like an ALB, nginx or Envoy) reads HTTP and can route `/api` and `/images` to different services.\n\nYou will also hear “that’s an L2 problem” for a switch or VLAN issue.',
      scene: { active: [0, 3] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- The Internet runs **TCP/IP**: Application, Transport, Internet, Link.\n- OSI Layers 5–7 become Application, Layers 1–2 become Link, and Layers 3 and 4 match.\n- The **5-layer** model is the handy middle ground.\n- **IP** is the narrow waist everyone agrees on.\n- **L4** means ports; **L7** means things like HTTP.',
      deeper:
        '- The Internet runs the **TCP/IP** stack: Application, Transport, Internet, Link.\n- OSI L5–L7 map to Application; L1–L2 map to Link; L3 and L4 map one-to-one.\n- The **5-layer** model is the practical middle ground.\n- **IP** is the narrow waist everything agrees on.\n- Use OSI numbers as vocabulary: **L4** = ports, **L7** = HTTP.',
      scene: { showCompare: true },
    },
  ],
  devNotes: [
    'When choosing a load balancer: pick **L4** (NLB, HAProxy in TCP mode) for raw speed, non-HTTP protocols or TLS passthrough; pick **L7** (ALB, nginx, Envoy) for path or header routing, retries and HTTP metrics.',
    'Your code mostly touches two layers: the socket API (Transport) and your protocol library (Application). `curl -v` shows both the TCP connect and the HTTP exchange.',
    'In Kubernetes, a Service is roughly an L4 construct, while an Ingress or Gateway is L7.',
    'Use `netstat -s` or `ss -s` for per-protocol statistics (IP, ICMP, TCP, UDP), which lines up neatly with the TCP/IP layers.',
  ],
  interview: [
    {
      q: 'How does the TCP/IP model map to the OSI model?',
      a: 'TCP/IP has four layers. **Application** covers OSI layers 5–7 (Session, Presentation, Application). **Transport** maps directly to OSI Layer 4. **Internet** maps to OSI Layer 3 (Network). **Link** covers OSI layers 1–2 (Physical and Data Link). Many people use a 5-layer hybrid that splits Link into Data Link and Physical.',
    },
    {
      q: 'What is the difference between an L4 and an L7 load balancer?',
      a: 'An **L4** load balancer forwards connections based on IP addresses and ports without inspecting the payload, so it is fast and protocol-agnostic. An **L7** load balancer terminates the connection and understands the application protocol, typically HTTP, so it can route by host, path or header, rewrite requests, retry and add security features, at the cost of more processing.',
    },
    {
      q: 'Where does TLS sit in the layered models?',
      a: 'It does not fit neatly. TLS runs on top of TCP and below application protocols like HTTP, so it is often described as sitting between Layer 4 and Layer 7. In OSI terms it performs session- and presentation-style functions (encryption, negotiation). In TCP/IP terms it is part of the application layer from the network’s point of view.',
    },
  ],
  pitfalls: [
    'Saying “TCP/IP” means only TCP and IP. It is the name of the whole protocol suite, including UDP, ICMP, DNS, HTTP and more.',
    'Calling an AWS ALB or nginx proxy an L4 load balancer. If it reads HTTP paths or headers, it is L7.',
    'Assuming QUIC is an application protocol because it runs over UDP. It is a full transport protocol that happens to use UDP for deployment.',
  ],
};

/* ───────────────────────── Lesson: Encapsulation (stack + packet) ───────────────────────── */
const ETH = { label: 'Eth hdr', tone: 'res' as const };
const IPH = { label: 'IP hdr', tone: 'ok' as const };
const TCPH = { label: 'TCP hdr', tone: 'req' as const };
const DATA = { label: 'HTTP data', tone: 'data' as const };
const FCS = { label: 'FCS', tone: 'res' as const };
const PRE = { label: 'Preamble', tone: 'ctrl' as const };

const encapsulation: Lesson = {
  id: 'encapsulation',
  title: 'Encapsulation',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Watch your data get wrapped in labelled layers on the way out, and unwrapped on the way in.',
  bigIdea: 'Encapsulation is like posting a gift: you wrap it, put it in a labelled box, put that box in a shipping crate, and the receiver unwraps each layer in reverse.',
  learn: [
    'How each layer wraps the data with its own label (a header)',
    'The difference between a frame, a packet and a segment',
    'How routers unwrap and rewrap data at every stop',
    'How much space the labels take, and why 1,500 bytes matters',
    'What happens when a packet is too big',
  ],
  metrics: ['Payload', 'Headers', 'On the wire'],
  visual: {
    type: 'stack',
    layers: [
      { name: 'Application', sub: 'HTTP, DNS (OSI L7)', pdu: 'Data', tone: 'data', info: 'Your program’s message, e.g. an HTTP request with headers and body.' },
      { name: 'Transport', sub: 'TCP / UDP (L4)', pdu: 'Segment', tone: 'req', info: 'Adds a TCP header (20+ bytes): source/destination ports, sequence and ACK numbers, flags, window.' },
      { name: 'Network', sub: 'IP (L3)', pdu: 'Packet', tone: 'ok', info: 'Adds an IP header (20 bytes for IPv4, 40 for IPv6): source/destination IP, TTL, protocol.' },
      { name: 'Data Link', sub: 'Ethernet, Wi-Fi (L2)', pdu: 'Frame', tone: 'res', info: 'Adds an Ethernet header (14 bytes: MACs and EtherType) and a 4-byte FCS trailer.' },
      { name: 'Physical', sub: 'copper, fiber, radio (L1)', pdu: 'Bits', tone: 'ctrl', info: 'Sends the frame as signals, preceded by an 8-byte preamble and followed by a 12-byte idle gap.' },
    ],
  },
  steps: [
    {
      label: 'Question',
      tag: 'problem',
      title: 'What actually leaves your computer?',
      body:
        'Your app asks a website for some data. To you, it’s just one request and one reply. But the wire can only carry bits. And every device on the way needs different information: which device is next, which computer it’s for, and which program. The answer is **encapsulation**. Each layer wraps the data in its own **header** (a label with information).',
      analogy: 'It’s like sending a gift. You wrap it, put it in a labelled box, then the box goes into a bigger shipping crate with its own label.',
      deeper:
        'Your code calls `fetch("https://example.com/api")`. You think in terms of a request and a response. But the wire only carries bits, and every device along the way needs different information: MAC addresses, IP addresses, ports.\n\nThe answer is **encapsulation**: each layer wraps what it gets from above in its own header, like envelopes inside envelopes.',
      scene: {},
    },
    {
      label: 'Data',
      tag: 'concept',
      title: 'Application: the message',
      body:
        'It all starts at the top. Your app builds a message, like `GET /api`, which means “please send me /api”. It might add some extra details too. (With HTTPS, this gets locked with encryption first, but we’ll skip that here.) To the app, this is just **data**. It hands the data down to the next layer and doesn’t worry about the rest.',
      analogy: 'This is the gift itself, before any wrapping paper goes on.',
      deeper:
        'It starts at the top. The HTTP library builds a message: `GET /api HTTP/1.1`, a `Host` header, maybe a JSON body. (With HTTPS, TLS encrypts this first; we skip that here.)\n\nTo the application, this is just **data**. It hands it to the transport layer through a socket and does not care what happens next.',
      scene: { active: [0], flow: 'down', packet: [DATA] },
      metrics: { Payload: '1,000 B', Headers: '0 B' },
    },
    {
      label: 'Segment',
      tag: 'technique',
      title: 'Transport: add a TCP label',
      body:
        'TCP sticks a **20-byte header** on the front. It holds **port numbers**: which program sent it, and which should get it, like 443 for secure websites. It also holds numbers that keep the pieces in order. Header plus data is called a **segment**. Big data gets chopped into pieces first, up to **1,460 bytes** each on normal Ethernet.',
      analogy: 'You wrap the gift and add a tag: “Piece 1 of 3, for apartment 443.”',
      deeper:
        'TCP prepends a **20-byte header** (more with options): source port (say `51544`), destination port `443`, sequence and acknowledgement numbers, flags and window size.\n\nHeader + data = a **segment**. If the data is large, TCP first chops it into pieces that will fit in a packet: up to **1,460 bytes** each on standard Ethernet. That limit is the MSS.',
      scene: { active: [1], flow: 'down', packet: [TCPH, DATA] },
      metrics: { Headers: '20 B' },
    },
    {
      label: 'Packet',
      tag: 'technique',
      title: 'Network: add an IP label',
      body:
        'Next, IP adds its own **20-byte header**. It holds the sender’s and receiver’s **IP addresses**. It also has a **TTL** (a hop counter that stops lost packets wandering forever). Header plus segment is called a **packet**. IP doesn’t peek inside. To IP, the TCP header is just part of the stuff it’s carrying.',
      analogy: 'You put the wrapped gift in a box and write the full street address on it. Whoever writes the address doesn’t open the wrapping.',
      deeper:
        'IP prepends its own **20-byte header** (IPv4; IPv6 uses 40): source and destination IP addresses, a **TTL** hop limit, and a protocol field saying “the payload is TCP”.\n\nHeader + segment = a **packet**. The IP layer does not look inside the segment. To IP, the TCP header is just payload.',
      scene: { active: [2], flow: 'down', packet: [IPH, TCPH, DATA] },
      metrics: { Headers: '40 B' },
    },
    {
      label: 'Frame',
      tag: 'technique',
      title: 'Data Link: labels on the front and back',
      body:
        'Ethernet wraps the packet with a **14-byte header** at the front, holding **MAC addresses**. It also adds a **4-byte trailer** at the end, called the **FCS** (a check number that spots damage). Header plus packet plus trailer is called a **frame**. Its MAC address points only to the **next stop**, usually your home router, not the final server.',
      analogy: 'The box goes into a shipping crate labelled “to the local depot”. That label only covers the next part of the trip.',
      deeper:
        'Ethernet wraps the packet with a **14-byte header** (destination MAC, source MAC, and an EtherType saying “IPv4 inside”) and a **4-byte FCS** trailer, a CRC-32 checksum of the whole frame.\n\nHeader + packet + trailer = a **frame**. The destination MAC is only the **next hop**, usually your router, not the final server.',
      callout: { kind: 'key', text: 'Data Link is the only layer here that adds a label at the end too, so the receiver can check the whole frame arrived safely.' },
      scene: { active: [3], flow: 'down', packet: [ETH, IPH, TCPH, DATA, FCS] },
      metrics: { Headers: '58 B' },
    },
    {
      label: 'Bits',
      tag: 'technique',
      title: 'Physical: onto the wire as bits',
      body:
        'Now the **NIC** (network card) turns the frame into signals. Before each frame, it sends a short **preamble** (a “get ready” pattern), so the receiver can catch the rhythm. After the frame, it leaves a tiny gap of silence. No new addresses are added here. Layer 1 only knows bits, sent at the connection’s speed.',
      analogy: 'The crate gets loaded onto the truck. The driver doesn’t read any of the labels; they just drive.',
      deeper:
        'The NIC turns the frame into signals. Before each frame it sends an **8-byte preamble** so the receiver can lock onto the timing, and after it waits a **12-byte gap** of silence.\n\nNo new addressing is added. Layer 1 only knows bits, transmitted at the link’s rate, for example 1 Gbps.',
      scene: { active: [4], flow: 'down', packet: [PRE, ETH, IPH, TCPH, DATA, FCS] },
      metrics: { 'On the wire': '1,078 B incl. preamble + gap' },
    },
    {
      label: 'Hops',
      tag: 'concept',
      title: 'Routers unwrap and rewrap',
      body:
        'At each stop, a **router** (a box that passes messages between networks) checks the frame for damage. Then it opens the outer frame to read the IP address inside. It lowers the TTL by one, picks the next stop, and wraps the packet in a **brand-new frame**. So MAC addresses change at every stop. The IP addresses inside usually stay the same the whole way.',
      analogy: 'At each depot, workers throw away the old crate, read the street address on the box, and pack it in a new crate for the next depot. The box itself is never opened.',
      deeper:
        'At each hop, a router receives the bits, checks the **FCS**, and strips the Ethernet frame to read the **IP header** inside. It decrements the TTL, picks the next hop, and wraps the packet in a **brand-new frame** with new MAC addresses.\n\nSo MAC addresses change at every hop, while the IP addresses and everything inside stay the same end to end (unless NAT rewrites them).',
      callout: { kind: 'tip', text: 'Switches only open the outer wrapper (Layer 2). Routers open two (Layers 2 and 3). The server opens them all.' },
      scene: { active: [2, 3, 4], flow: 'up', packet: [IPH, TCPH, DATA] },
    },
    {
      label: 'Unwrap',
      tag: 'technique',
      title: 'Unwrapping at the other end',
      body:
        'At the server, everything happens in reverse:\n\n- **L2** checks the frame and removes it.\n- **L3** checks the IP address is its own, then removes that header.\n- **L4** reads the port, puts the pieces in order, and removes its header.\n- **L7** gets the original message, exactly as it was sent.\n\nEach layer only reads its own label.',
      analogy: 'Your friend opens the crate, then the box, then the wrapping paper, and finally finds the gift, just as you wrapped it.',
      deeper:
        'At the destination the process runs in reverse:\n\n- **L2** checks the FCS and that the MAC is its own, then strips the frame.\n- **L3** checks the IP is its own, sees “protocol = TCP”, strips the header.\n- **L4** reads port `443`, puts segments in order, ACKs them, strips the header.\n- **L7** receives the original HTTP request, exactly as sent.\n\nEach layer reads only its own header.',
      scene: { active: [1, 0], flow: 'up', packet: [DATA] },
    },
    {
      label: 'Overhead',
      tag: 'tradeoff',
      title: 'Labels take space: the 1,500-byte limit',
      body:
        'A normal Ethernet frame can carry an IP packet of up to **1,500 bytes**. This limit is called the **MTU**. The IP and TCP labels use 40 bytes, leaving 1,460 bytes for real data. So about 95% of a full frame is useful data. Tiny messages are worse: one key press can need around 90 bytes of labels! VPNs add even more labels.',
      analogy: 'If a crate can hold 1,500 grams, the boxes and wrapping use up some of that. Posting one small sweet in all that packaging wastes a lot.',
      deeper:
        'Ethernet’s **MTU** is 1,500 bytes: the biggest IP packet a frame can carry. Minus 20 bytes IP and 20 bytes TCP leaves **1,460 bytes** of data. On the wire a full frame costs 1,538 bytes, so about **95%** is useful data.\n\nTiny messages are far worse: a 1-byte keystroke over SSH still pays roughly 90 bytes of headers. Tunnels and VPNs add their own headers, shrinking the usable MTU, often to around 1,420 bytes.',
      callout: { kind: 'warn', text: 'If a packet is too big and marked “don’t split me”, a router throws it away and sends back a “too big” message. If a firewall blocks that message, big downloads can freeze for no clear reason.' },
      scene: { active: [2, 3], packet: [ETH, IPH, TCPH, DATA, FCS] },
      metrics: { Payload: '1,460 B', Headers: '58 B', 'On the wire': '1,538 B (≈95% efficient)' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Going **down**, each layer adds a label: data → **segment** (TCP) → **packet** (IP) → **frame** (Ethernet) → bits.\n- Going **up**, each layer checks and removes its own label.\n- Routers rewrap frames at every stop: MAC addresses change, IP addresses stay.\n- The **MTU** of 1,500 bytes leaves 1,460 bytes for TCP data.',
      deeper:
        '- Going **down**, each layer adds a header: data → **segment** (TCP) → **packet** (IP) → **frame** (Ethernet, plus FCS trailer) → bits.\n- Going **up**, each layer checks and strips its own header.\n- Routers rewrap frames at every hop; IP addresses stay, MACs change.\n- **MTU 1500** leaves 1,460 bytes for TCP data.\n\nTry it: `ping -f -l 1472 8.8.8.8` (Windows) or `ping -M do -s 1472 8.8.8.8` (Linux) tests a full 1,500-byte packet.',
      scene: { active: [0, 1, 2, 3, 4], flow: 'down', packet: [ETH, IPH, TCPH, DATA, FCS] },
    },
  ],
  devNotes: [
    'Open Wireshark, capture one `curl http://example.com` and expand a packet: you will see Ethernet → IPv4 → TCP → HTTP, exactly the nesting from this lesson.',
    'Many small writes waste bandwidth on headers. Buffer output and send larger chunks; disable Nagle (`TCP_NODELAY`) only when latency matters more than efficiency.',
    'Behind VPNs, overlays (VXLAN, WireGuard) or PPPoE the effective MTU is smaller. If large requests hang while small ones work, suspect MTU and check with `ping` using the Don’t Fragment flag.',
    'Docker and Kubernetes networks often set MTU to 1450 or lower; mismatched MTUs between nodes cause odd, size-dependent failures.',
  ],
  interview: [
    {
      q: 'Explain encapsulation in networking.',
      a: 'As data moves down the stack, each layer treats what it receives as payload and adds its own header (and Ethernet adds a trailer). Application data becomes a TCP **segment**, then an IP **packet**, then an Ethernet **frame**, then bits. The receiver reverses this, with each layer reading and removing only its own header. Layers stay independent because they never interpret each other’s headers.',
    },
    {
      q: 'What changes and what stays the same as a packet crosses several routers?',
      a: 'The Layer 2 frame is replaced at every hop: new source and destination MAC addresses and a new FCS. The IP header stays mostly the same, with source and destination addresses unchanged, but the TTL is decremented and the header checksum updated. NAT devices are the exception, rewriting addresses and ports. The TCP segment and data are untouched.',
    },
    {
      q: 'What is the MTU, and what is the MSS on a standard Ethernet link?',
      a: 'The **MTU** is the largest IP packet a link can carry, 1,500 bytes for standard Ethernet. The **MSS** is the largest TCP payload per segment: MTU minus the IP and TCP headers, so 1,500 − 20 − 20 = **1,460 bytes** for IPv4 without options (1,440 with IPv6). Hosts advertise MSS during the TCP handshake.',
    },
    {
      q: 'Large file uploads over a VPN hang, but small requests work fine. What is likely going on?',
      a: 'Probably an MTU problem. The VPN adds headers, so full-size 1,500-byte packets no longer fit. Normally a router replies with an ICMP “fragmentation needed” message so the sender shrinks its packets (Path MTU Discovery). If a firewall blocks that ICMP, big packets vanish silently. Fixes: allow the ICMP, lower the interface MTU, or clamp the TCP MSS on the tunnel.',
    },
  ],
  pitfalls: [
    'Using “packet” for everything. Precisely: segment (L4), packet (L3), frame (L2). The distinction matters when reading logs and captures.',
    'Thinking MAC addresses travel end to end. They are only valid for one hop; each router builds a new frame.',
    'Blocking all ICMP “for security”. It breaks Path MTU Discovery and causes hard-to-debug hangs on large transfers.',
  ],
};

const chapter: Chapter = {
  id: 'layers',
  num: 2,
  title: 'Layered Models',
  blurb: 'The OSI and TCP/IP models, and how each layer wraps your data on its way to the wire.',
  lessons: [osiModel, tcpIpModel, encapsulation],
  quiz: [
    {
      q: 'Which OSI layer is responsible for routing packets between different networks using IP addresses?',
      options: ['Data Link', 'Transport', 'Network', 'Session'],
      answer: 2,
      explain: 'Layer 3, the Network layer, handles logical addressing and routing. Routers operate there.',
    },
    {
      q: 'A switch forwards traffic based on which address?',
      options: ['MAC address', 'IP address', 'Port number', 'Domain name'],
      answer: 0,
      explain: 'Switches are Layer 2 devices that learn and forward by destination MAC address.',
    },
    {
      q: 'In the 4-layer TCP/IP model, OSI layers 5, 6 and 7 are combined into…',
      options: ['Transport', 'Internet', 'Link', 'Application'],
      answer: 3,
      explain: 'TCP/IP folds Session, Presentation and Application into a single Application layer.',
    },
    {
      q: 'You need to route `/api/*` to one service and `/static/*` to another. Which load balancer do you need?',
      options: ['An L2 switch', 'An L7 load balancer', 'An L4 load balancer', 'A Layer 1 repeater'],
      answer: 1,
      explain: 'Routing by URL path requires reading HTTP, which only a Layer 7 load balancer does. An L4 one only sees IPs and ports.',
    },
    {
      q: 'What is the PDU at the Transport layer when using TCP?',
      options: ['Frame', 'Packet', 'Segment', 'Bit'],
      answer: 2,
      explain: 'TCP’s unit is a segment. IP carries packets and Ethernet carries frames.',
    },
    {
      q: 'As a packet crosses three routers to reach a server, which field changes at every hop?',
      options: ['Destination IP address', 'TCP destination port', 'HTTP Host header', 'Destination MAC address'],
      answer: 3,
      explain: 'Each router builds a new Ethernet frame addressed to the next hop, so MACs change. IP addresses and everything inside stay the same (without NAT).',
    },
    {
      q: 'On a standard Ethernet link (MTU 1500) with IPv4 and TCP without options, the maximum TCP payload per segment is…',
      options: ['1,460 bytes', '1,500 bytes', '1,518 bytes', '1,480 bytes'],
      answer: 0,
      explain: '1,500 minus 20 bytes of IP header and 20 bytes of TCP header leaves an MSS of 1,460 bytes.',
    },
  ],
  terms: {
    ISO: { full: 'International Organization for Standardization', desc: 'The standards body that published the OSI model.' },
    JPEG: { full: 'Joint Photographic Experts Group', desc: 'A common lossy image format.' },
    PPPoE: { full: 'Point-to-Point Protocol over Ethernet', desc: 'Used by many DSL/fiber ISPs; adds 8 bytes, lowering MTU to 1492.' },
  },
};

export default chapter;
