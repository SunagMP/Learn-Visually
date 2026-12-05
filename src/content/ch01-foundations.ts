import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: What is a network? (topology) ───────────────────────── */
const whatIsANetwork: Lesson = {
  id: 'what-is-a-network',
  title: 'What Is a Network?',
  minutes: 9,
  level: 'Beginner',
  summary: 'A network is just devices joined together so they can share things, from two gadgets in one room to the whole Internet.',
  bigIdea: 'A network is like a road system: devices are houses, cables and Wi-Fi are roads, and messages are cars driving between them.',
  learn: [
    'What nodes (devices) and links (connections) are',
    'Which devices use data and which just pass it along',
    'Small and big networks: PAN, LAN, MAN and WAN',
    'Two ways to talk: asking a server, or sharing as equals',
    'Why the Internet is called a “network of networks”',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 80, y: 110, label: 'Laptop', sub: '192.168.1.20', info: 'A host: an end device that runs applications and creates or consumes data.' },
      { id: 'ph', kind: 'phone', x: 80, y: 280, label: 'Phone', sub: '192.168.1.21', info: 'Another host on the same home network, connected over Wi-Fi.' },
      { id: 'watch', kind: 'host', x: 210, y: 360, label: 'Smartwatch', info: 'Talks to the phone over Bluetooth: a tiny personal area network.' },
      { id: 'ap', kind: 'ap', x: 210, y: 190, label: 'Wi-Fi AP', info: 'A network device: it bridges wireless hosts onto the wired network. It runs no apps of its own for you.' },
      { id: 'rt', kind: 'router', x: 340, y: 190, label: 'Home router', sub: '203.0.113.7', info: 'Connects your home LAN to your ISP. Usually also does NAT, DHCP and Wi-Fi in one box.' },
      { id: 'isp', kind: 'isp', x: 470, y: 190, label: 'ISP', info: 'Your Internet Service Provider: its metro and backbone networks carry your traffic onward.' },
      { id: 'net', kind: 'cloud', x: 600, y: 190, label: 'Internet', info: 'Tens of thousands of independent networks (autonomous systems) that agree to exchange traffic.' },
      { id: 'srv', kind: 'server', x: 720, y: 80, label: 'Web server', sub: '93.184.216.34', info: 'A host that waits for requests and serves responses: the “server” in client–server.' },
      { id: 'peer', kind: 'laptop', x: 720, y: 310, label: 'Friend’s PC', info: 'In peer-to-peer, this machine is both a client and a server.' },
    ],
    links: [
      { from: 'pc', to: 'ap', label: 'Wi-Fi', dashed: true },
      { from: 'ph', to: 'ap', dashed: true },
      { from: 'ph', to: 'watch', label: 'Bluetooth', dashed: true },
      { from: 'ap', to: 'rt' },
      { from: 'rt', to: 'isp', label: 'fiber' },
      { from: 'isp', to: 'net' },
      { from: 'net', to: 'srv' },
      { from: 'net', to: 'peer' },
    ],
  },
  steps: [
    {
      label: 'Sharing',
      tag: 'problem',
      title: 'Two devices want to share a photo',
      body:
        'You want to send a photo from your laptop to your phone. They sit in the same room, but they are two separate machines. Something has to carry the photo between them. Both sides also need to agree on how to do it. That path plus the rules is called a **network**. The whole Internet grows from this simple idea!',
      analogy: 'Imagine two houses on the same street. To share something, you need a road between them, and some traffic rules that everyone follows.',
      deeper:
        'You want to send a photo from your laptop to your phone. They are in the same room, but they are separate computers with separate memory.\n\nSomething has to carry the bits from one to the other, and both sides need to agree on how. That “something plus the rules” is a **network**. Everything in this course, up to the global Internet, grows out of this simple idea.',
      scene: {
        hide: ['rt', 'isp', 'net', 'srv', 'peer', 'watch'],
        packets: [{ path: ['pc', 'ap', 'ph'], label: 'photo.jpg', tone: 'data' }],
      },
    },
    {
      label: 'Nodes & links',
      tag: 'concept',
      title: 'Nodes and links',
      body:
        'Every network has just two parts. **Nodes** are the devices, like laptops, phones and routers. **Links** are the connections between them. A link can be a cable, or invisible radio waves like Wi-Fi. Each link has a **bandwidth** (how much it can carry each second). It also has a **latency** (how long a message takes to cross it).',
      analogy: 'Think of a map of your town. The houses are the nodes, and the roads that join them are the links.',
      deeper:
        'Every network diagram has just two ingredients:\n\n- **Nodes**: the devices (laptops, phones, routers, servers).\n- **Links**: the medium connecting them, wired (copper, fiber) or wireless (Wi-Fi, Bluetooth, cellular).\n\nA link has properties you will meet again and again: how many bits per second it carries (**bandwidth**) and how long a bit takes to cross it (**latency**).',
      callout: { kind: 'key', text: 'A network is a group of devices (nodes) joined by connections (links), plus rules called **protocols** that everyone follows.' },
      scene: {
        hide: ['rt', 'isp', 'net', 'srv', 'peer', 'watch'],
        active: ['pc', 'ph', 'ap'],
        hot: ['pc-ap', 'ph-ap'],
        notes: [
          { at: 'ap', text: 'node', pos: 'top' },
          { at: 'pc', text: 'link = the radio\nchannel to the AP', pos: 'right' },
        ],
      },
    },
    {
      label: 'Hosts',
      tag: 'concept',
      title: 'Hosts vs helper devices',
      body:
        'Nodes come in two kinds. **Hosts** are the devices you actually use, like laptops, phones and game consoles. Messages start and end at hosts. **Network devices** are helpers that just pass messages along. A **router** (a box that passes messages between networks) is one. A **switch** (a box that links devices in one place) is another. Hosts talk. Helpers relay.',
      analogy: 'Houses are where people live and send letters from. Roundabouts and crossroads don’t live anywhere; they just help cars get where they’re going.',
      deeper:
        'Nodes come in two flavours:\n\n- **Hosts** (end systems) run your applications and are where data starts and ends: laptops, phones, servers, smart TVs.\n- **Network devices** exist only to move data between hosts: switches, routers, access points, firewalls.\n\nA host *speaks*; a network device *relays*. Your home router is a network device, even though it also has a small admin web page.',
      scene: {
        hide: ['isp', 'net', 'srv', 'peer', 'watch'],
        active: ['pc', 'ph'],
        dim: ['ap', 'rt'],
        tables: [
          {
            title: 'Two kinds of node',
            cols: ['Host', 'Network device'],
            rows: [
              ['Laptop, phone', 'Switch'],
              ['Web server', 'Router'],
              ['Smart TV, IoT', 'Access point'],
              ['Creates/uses data', 'Forwards data'],
            ],
            hi: [3],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'LAN',
      tag: 'concept',
      title: 'LAN: the network in your building',
      body:
        'A **LAN** is a small network inside one home, school or office. Your laptop, phone and printer join it by cable or Wi-Fi. Everything is close together, so a LAN is fast and cheap. You or your family own it. Each device gets its own address on the LAN, a bit like a house number.',
      analogy: 'A LAN is like the little streets in your own neighbourhood. They’re short and quick to drive, and they belong to the people who live there.',
      deeper:
        'A **LAN** covers one home, office or floor, usually up to a few hundred metres. Devices are joined by Ethernet cables and Wi-Fi, and the whole thing is owned by you or your company.\n\nLANs are fast (1–10 Gbps wired is common in 2026) and cheap because the distances are short. Run `ipconfig` (Windows) or `ip addr` (Linux/macOS) to see your address on your LAN.',
      callout: { kind: 'tip', text: 'Addresses that start with 192.168 or 10. are private home addresses. Millions of homes reuse them, so they never show up on the public Internet.' },
      scene: {
        hide: ['isp', 'net', 'srv', 'peer', 'watch'],
        active: ['pc', 'ph', 'ap', 'rt'],
        zones: [{ label: 'LAN (your home)', x: 25, y: 55, w: 375, h: 300, tone: 'ok' }],
        packets: [{ path: ['pc', 'ap', 'rt'], label: 'frame', tone: 'req' }],
      },
    },
    {
      label: 'PAN',
      tag: 'concept',
      title: 'PAN: the network around you',
      body:
        'A **PAN** is even tinier. It covers just a few steps around one person. Your phone talking to a smartwatch or wireless earbuds is a PAN. They use **Bluetooth** (short-range radio) to talk. PANs don’t reach far and aren’t super fast. But they use very little power, so a watch battery can last for days.',
      analogy: 'A PAN is like your own driveway. It only goes a few steps, but it connects the things you carry around with you.',
      deeper:
        'A **PAN** is even smaller: the few metres around one person. Your phone talking to a smartwatch or earbuds over **Bluetooth** is a PAN, and so is a laptop using a wireless mouse.\n\nPANs trade range and speed for very low power, which is why a watch can stay connected for days on a tiny battery.',
      scene: {
        hide: ['isp', 'net', 'srv', 'peer'],
        active: ['ph', 'watch'],
        dim: ['pc', 'ap', 'rt'],
        hot: ['ph-watch'],
        zones: [{ label: 'PAN', x: 30, y: 230, w: 250, h: 200, tone: 'ctrl' }],
        packets: [{ path: ['watch', 'ph'], label: 'heart rate', tone: 'data' }],
      },
    },
    {
      label: 'WAN',
      tag: 'concept',
      title: 'MAN and WAN: city-sized and world-sized',
      body:
        'Once a message leaves your home router, it travels on networks owned by other companies. A **MAN** covers a whole city. A **WAN** stretches across countries, and even under oceans, using very long cables. People and businesses rent space on them from providers. Longer trips take more time, cost more, and have more places where things can go wrong.',
      analogy: 'When you leave your neighbourhood, you join the city roads (a MAN), then the big highways between countries (a WAN). Someone else builds and looks after those roads.',
      deeper:
        'Once traffic leaves your router it enters networks you do not own:\n\n- A **MAN** spans a city, like an ISP’s metro fiber ring or a university campus spread across town.\n- A **WAN** spans countries and oceans, built from long-haul fiber and undersea cables.\n\nYou rent WAN capacity from providers. Longer distances mean more delay, more cost and more things that can go wrong.',
      scene: {
        hide: ['srv', 'peer'],
        active: ['rt', 'isp', 'net'],
        zones: [
          { label: 'LAN', x: 25, y: 55, w: 375, h: 300, tone: 'ok' },
          { label: 'WAN (rented from providers)', x: 410, y: 110, w: 370, h: 165, tone: 'req' },
        ],
        packets: [{ path: ['pc', 'ap', 'rt', 'isp', 'net'], label: 'packet', tone: 'req' }],
      },
    },
    {
      label: 'Client–server',
      tag: 'technique',
      title: 'Client and server: ask and answer',
      body:
        'Most of the time, one side asks and the other answers. The **client**, like your web browser, sends a request: “Please send me this page.” The **server** (a computer that is always on, waiting for requests) sends back the reply. Websites, email and most apps work this way. It’s easy to manage, because the server keeps the official copy of everything.',
      analogy: 'Think of a big shop at a famous address in town. Shoppers (clients) drive there and ask for things, and the shop (the server) is always open to hand them over.',
      deeper:
        'Most traffic follows the **client–server** model. The **client** (your browser) starts the conversation and sends a request. The **server** waits, always on, at a well-known address, and sends back a response.\n\nThe web, email, banking apps and almost every API you will build work this way. It is simple to secure and manage because the server is the single source of truth.',
      scene: {
        hide: ['peer'],
        active: ['pc', 'srv'],
        packets: [
          { path: ['pc', 'ap', 'rt', 'isp', 'net', 'srv'], label: 'GET /', tone: 'req' },
          { path: ['srv', 'net', 'isp', 'rt', 'ap', 'pc'], label: '200 OK', tone: 'res', delay: 5.8 },
        ],
      },
    },
    {
      label: 'Peer-to-peer',
      tag: 'tradeoff',
      title: 'Peer-to-peer: everyone shares',
      body:
        'In **peer-to-peer** (P2P), every device can ask *and* answer. With BitTorrent, you download small pieces of a big file from many people at once. Some video calls send pictures straight between the people talking. Each new user brings more sharing power. The catch: peers come and go, are harder to trust, and home routers often block them.',
      analogy: 'Imagine neighbours swapping toys directly from house to house, with no shop in the middle. Each new neighbour brings more toys to share.',
      deeper:
        'In **peer-to-peer** (P2P), every node can both request and serve. BitTorrent downloads pieces of a file from many peers at once, and WebRTC video calls send media directly between participants.\n\nP2P scales well because every new user adds capacity. The catch: peers come and go, are hard to trust, and often sit behind home routers that block incoming connections.',
      callout: { kind: 'warn', text: 'Even P2P apps usually need a helper server so peers can find each other, and a backup relay for when they can’t connect directly.' },
      scene: {
        active: ['pc', 'peer'],
        dim: ['srv'],
        packets: [
          { path: ['pc', 'ap', 'rt', 'isp', 'net', 'peer'], label: 'chunk 7', tone: 'data' },
          { path: ['peer', 'net', 'isp', 'rt', 'ap', 'pc'], label: 'chunk 12', tone: 'data', delay: 1.1 },
        ],
      },
    },
    {
      label: 'Internet',
      tag: 'example',
      title: 'The Internet: a network of networks',
      body:
        'No single company owns the Internet. It is more than 75,000 separate networks, run by phone companies, schools, clouds and businesses. They all agree to pass messages to each other using shared rules, mainly **IP** (the Internet’s addressing rules). Your message hops from your home, to your provider, across big backbone networks, and into the website’s network.',
      analogy: 'It’s like all the towns in the world joining their roads together. Each town looks after its own streets, but everyone uses the same road signs, so cars can drive anywhere.',
      deeper:
        'There is no single “Internet company”. The Internet is over 75,000 independently run networks (ISPs, clouds, universities, companies) that agree to exchange traffic using common protocols, mainly **IP**.\n\nYour packet hops from your LAN to your ISP, across one or more backbone networks, into the destination’s network. Run `tracert example.com` (Windows) or `traceroute example.com` to see each hop.',
      callout: { kind: 'key', text: 'Internet means “inter-network”: networks joined together. It works because everyone shares the same rules, not because one boss runs it.' },
      scene: {
        active: ['rt', 'isp', 'net'],
        hot: ['rt-isp', 'isp-net'],
        notes: [
          { at: 'net', text: '~75,000 networks\nglued together by IP', pos: 'bottom', tone: 'ok' },
          { at: 'isp', text: 'hop 2', pos: 'top' },
        ],
        packets: [{ path: ['pc', 'ap', 'rt', 'isp', 'net', 'srv'], label: 'IP packet', tone: 'req' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A network is **devices** (nodes) joined by **connections** (links), plus shared rules.\n- **Hosts** use data; **network devices** pass it along.\n- Sizes grow from **PAN** (around you) to **LAN** (your building), **MAN** (a city) and **WAN** (the world).\n- **Client–server**: one side asks, one answers. **P2P**: everyone does both.\n- The **Internet** is lots of networks joined together by IP.',
      deeper:
        '- A network = **nodes** + **links** + agreed rules.\n- **Hosts** create and use data; **network devices** forward it.\n- Sizes grow from **PAN** (metres) to **LAN** (building), **MAN** (city) and **WAN** (world).\n- **Client–server** has a central server; **P2P** makes every node both.\n- The **Internet** is many independent networks joined by IP.\n\nTry it: `ping 8.8.8.8` checks that you can reach a host on another network.',
      scene: { active: ['pc', 'ph', 'watch', 'ap', 'rt', 'isp', 'net', 'srv', 'peer'] },
    },
  ],
  devNotes: [
    'When an app “can’t connect”, locate the failure by scope: same machine (`localhost`), same LAN (another device’s 192.168.x.x), or the Internet (`ping 8.8.8.8`, then a hostname).',
    'Your dev laptop’s 192.168.x.x address only works inside your LAN; to share a local server with a teammate elsewhere you need a tunnel or a deployed environment.',
    'Most backend code is client–server, but your service is usually *also* a client of databases, caches and other APIs. Treat every outbound call as a network call that can fail.',
    'Use `tracert` / `traceroute` (or `mtr` on Linux) to see how many networks your traffic crosses between you and a server.',
  ],
  interview: [
    {
      q: 'What is the difference between a host and a router?',
      a: 'A **host** is an end system that runs applications and is the source or destination of data, such as a laptop or a server. A **router** is a network device that forwards packets between networks based on their destination IP address. Hosts generally do not forward other machines’ traffic; routers exist to do exactly that.',
    },
    {
      q: 'Compare client–server and peer-to-peer architectures.',
      a: 'In **client–server**, clients send requests to always-on servers at known addresses; it is easy to secure and keep consistent, but the server can become a bottleneck. In **peer-to-peer**, nodes act as both client and server, so capacity grows with users, but peers are unreliable, hard to trust and often behind NAT. Many real systems are hybrids.',
    },
    {
      q: 'Why is the Internet described as a “network of networks”?',
      a: 'Because it is not one network with one owner. It is tens of thousands of independently operated networks (ISPs, clouds, enterprises) that interconnect and exchange traffic using shared protocols: IP for addressing and forwarding, and BGP for exchanging routes between networks.',
    },
  ],
  pitfalls: [
    'Thinking the Internet and the web are the same thing. The web (HTTP) is one application running on top of the Internet, alongside email, DNS, games and video calls.',
    'Assuming “Wi-Fi” means “Internet”. Wi-Fi only connects you to the LAN; you can have full Wi-Fi bars and no Internet if the router’s uplink is down.',
    'Believing a server is a special kind of computer. “Server” is a role: any host running software that answers requests is a server.',
  ],
};

/* ───────────────────────── Lesson: Bandwidth & latency (BandwidthPipe) ───────────────────────── */
const bandwidthLatency: Lesson = {
  id: 'bandwidth-latency',
  title: 'Bandwidth, Latency & Friends',
  minutes: 11,
  level: 'Beginner',
  summary: 'Why a fast Internet plan can still feel slow: how much a connection carries is not the same as how long the trip takes.',
  bigIdea: 'A connection is like a highway: bandwidth is how many lanes it has, and latency is how long the drive takes.',
  learn: [
    'The difference between bandwidth, latency, throughput and jitter',
    'The four things that slow a message down',
    'Why even light can’t travel instantly',
    'When distance matters most, and when size matters most',
    'What a round trip (RTT) is, and how to measure it with ping',
  ],
  metrics: ['Bandwidth', 'Latency', 'Dominated by'],
  visual: { type: 'custom', widget: 'BandwidthPipe' },
  steps: [
    {
      label: 'Puzzle',
      tag: 'problem',
      title: 'Fast connection, slow app?',
      body:
        'Your family pays for fast Internet, and a speed test looks great. Yet an app that talks to a faraway computer still feels slow. A faster plan barely helps. Why? Because “speed” mixes up two things: **how much** data can travel each second, and **how long** each bit takes to arrive. Try the sliders as we go!',
      analogy: 'Imagine a highway to a far-off city. Adding more lanes lets more cars drive at once, but each car still has a long drive ahead.',
      deeper:
        'You pay for 100 Mbps, a speed test looks great, yet your app’s API calls to a faraway server still feel sluggish. Upgrading to 1 Gbps barely helps.\n\nThat is because “speed” hides two different things: **how much** data the link can carry per second, and **how long** each bit takes to arrive. Think of a pipe: its *width* and its *length*. Play with the sliders as we go.',
      scene: { bandwidth: 100, latency: 40, size: 2 },
      metrics: { Bandwidth: '100 Mbps', Latency: '40 ms' },
    },
    {
      label: 'Bandwidth',
      tag: 'concept',
      title: 'Bandwidth: how wide the road is',
      body:
        '**Bandwidth** is the most data a connection can carry each second. We measure it in **bits** per second. A bit is a tiny 1 or 0. More bandwidth moves more data at once, but no single bit arrives sooner. Careful: file sizes use **bytes**, and 1 byte is 8 bits. So a 2 MB photo is 16 megabits.',
      analogy: 'Bandwidth is the number of lanes on the highway. Ten lanes carry more cars per minute than two, but the trip isn’t any shorter.',
      deeper:
        '**Bandwidth** is the maximum rate a link can carry, in bits per second: Mbps or Gbps. A wider pipe moves more water per second, but it does not make any single drop arrive sooner.\n\nWatch the units: network speeds use **bits**, file sizes use **bytes**. A 2 MB file is 16 megabits, so on 1000 Mbps it takes about 16 ms to push onto the wire.',
      callout: { kind: 'tip', text: 'To turn Mbps into megabytes per second, divide by 8. So a 100 Mbps connection moves at most about 12.5 MB each second.' },
      scene: { bandwidth: 1000, latency: 40, size: 2 },
      metrics: { Bandwidth: '1000 Mbps', 'Dominated by': 'Latency' },
    },
    {
      label: 'Latency',
      tag: 'concept',
      title: 'Latency: how long the trip takes',
      body:
        '**Latency** is how long one bit takes to get from sender to receiver. We measure it in **milliseconds** (ms), and 1,000 ms make 1 second. Short trips have low latency. Inside your home it’s under 1 ms. Across a big country it’s about 30 to 50 ms. Halfway around the world it can be 100 to 150 ms.',
      analogy: 'Latency is the length of the drive. A trip to the next street is quick. A trip across the country takes ages, however many lanes there are.',
      deeper:
        '**Latency** is how long one bit takes to get from sender to receiver, in milliseconds. It is the length of the pipe: a longer pipe means a longer wait before the first drop comes out, no matter how wide it is.\n\nTypical one-way numbers: same LAN under 1 ms, same city 2–10 ms, across a continent 30–50 ms, across the planet 100–150 ms.',
      scene: { bandwidth: 100, latency: 150, size: 2 },
      metrics: { Bandwidth: '100 Mbps', Latency: '150 ms' },
    },
    {
      label: 'Delays',
      tag: 'concept',
      title: 'Four things that slow you down',
      body:
        'At every stop along the way, four kinds of delay add up:\n\n- **Travel time** (propagation): covering the distance itself.\n- **Loading time** (transmission): pushing all the bits onto the wire.\n- **Waiting in line** (queuing): sitting behind other messages in a busy router.\n- **Thinking time** (processing): the router reading the address. This one is tiny.',
      analogy: 'A road trip has driving time, time to load the car, waiting at traffic lights, and a quick look at the map at each junction.',
      deeper:
        'Every hop adds four kinds of delay:\n\n- **Propagation**: distance ÷ signal speed. Physics.\n- **Transmission**: packet size ÷ bandwidth. A 1500-byte packet takes 1.2 ms on 10 Mbps, but 12 µs on 1 Gbps.\n- **Queuing**: waiting behind other packets in a busy router. Highly variable.\n- **Processing**: the router reading headers and choosing a port. Microseconds.',
      callout: { kind: 'key', text: 'More bandwidth only speeds up the loading time. It can’t shorten the travel time, which is often the biggest part.' },
      scene: { bandwidth: 10, latency: 20, size: 1 },
      metrics: { Bandwidth: '10 Mbps', Latency: '20 ms', 'Dominated by': 'Bandwidth' },
    },
    {
      label: 'Light',
      tag: 'concept',
      title: 'Nothing beats the speed of light',
      body:
        'Inside a fiber cable (a thin glass thread that carries light), signals travel about **200,000 km every second**. That’s super fast, but not instant. New York to London is about 5,600 km. So a message needs at least 28 ms one way. Real cables bend and pass through lots of equipment, so it takes longer. No upgrade can beat physics!',
      analogy: 'Even the fastest race car has a top speed. If the city is far away, the drive takes time no matter what.',
      deeper:
        'Light in fiber travels at about **200,000 km/s**, two-thirds of its speed in a vacuum. That is roughly **5 µs per km**, or 1 ms per 200 km.\n\nNew York to London is about 5,600 km, so the one-way minimum is about 28 ms and a round trip at least 56 ms. Real cables do not run in straight lines and add equipment, so you see 70+ ms. No upgrade can beat physics.',
      callout: { kind: 'tip', text: 'The only way to beat distance is to move closer. That’s why big websites keep copies of their content in many cities around the world.' },
      scene: { bandwidth: 100, latency: 35, size: 2 },
      metrics: { Bandwidth: '100 Mbps', Latency: '35 ms' },
    },
    {
      label: 'RTT',
      tag: 'concept',
      title: 'RTT: there and back again',
      body:
        'Most messages need a reply. So what really counts is the **round-trip time** (RTT): the time to go there *and* come back. That’s about double the one-way latency. The `ping` command measures it for you. Opening a web page often needs about four round trips before anything useful arrives. With a 100 ms RTT, that’s already 400 ms of waiting!',
      analogy: 'It’s like driving to a friend’s house to ask a question, then driving home with the answer. If you need four answers, one after another, that’s four whole trips.',
      deeper:
        'Most conversations need a reply, so what matters is the **round-trip time** (RTT): request out, response back, about 2 × one-way latency.\n\n`ping example.com` reports RTT directly. Many operations cost several round trips before any useful data flows: a DNS lookup (1), the TCP handshake (1), TLS 1.3 (1), then the HTTP request itself (1). On a 100 ms RTT, that is 400 ms before the first byte.',
      scene: { bandwidth: 100, latency: 100, size: 0.05 },
      metrics: { Latency: '100 ms one way = 200 ms RTT', 'Dominated by': 'Latency' },
    },
    {
      label: 'Small file',
      tag: 'example',
      title: 'Small message, far away: distance wins',
      body:
        'Most app messages are small, about 50 KB. Imagine sending one from India to a computer in the USA. Loading the bits onto the wire takes under **1 ms**. The trip itself takes about **200 ms**. Doubling bandwidth saves almost nothing! To make it faster, move the computer closer or make fewer trips. Most web traffic is like this.',
      analogy: 'Delivering one small letter across the country? Adding lanes doesn’t help. A shorter route, or fewer trips, does.',
      deeper:
        'A typical API response is around 50 KB. On a 500 Mbps link with 200 ms latency (say, Mumbai to a server in Virginia), the transfer part is under **1 ms** and the latency part is **200 ms**.\n\nDoubling bandwidth saves you nothing noticeable. Cutting latency, by moving the server closer or making fewer round trips, is the only real fix. Most web and API traffic looks like this.',
      callout: { kind: 'key', text: 'For small messages, latency matters most. Make fewer trips and shorten the distance.' },
      scene: { bandwidth: 500, latency: 200, size: 0.05 },
      metrics: { Bandwidth: '500 Mbps', Latency: '200 ms', 'Dominated by': 'Latency' },
    },
    {
      label: 'Big file',
      tag: 'example',
      title: 'Big download: lanes win',
      body:
        'Now download a 100 MB game update on a 50 Mbps connection. That’s 800 megabits, so it takes about **16 seconds**. The 40 ms trip time hardly matters. Here a faster plan really helps: at 500 Mbps it takes just 1.6 seconds. Video streaming and big backups work like this too.',
      analogy: 'Moving a whole town’s worth of boxes? Now more lanes are a huge help, because you have thousands of trucks to send.',
      deeper:
        'Now download a 100 MB game update over a 50 Mbps link with 40 ms latency. The transfer part is 800 megabits ÷ 50 Mbps = **16 seconds**. The 40 ms of latency is a rounding error.\n\nHere a faster plan really helps: at 500 Mbps the same download takes 1.6 s. Video streaming, backups and large uploads live in this bandwidth-bound world.',
      scene: { bandwidth: 50, latency: 40, size: 100 },
      metrics: { Bandwidth: '50 Mbps', Latency: '40 ms', 'Dominated by': 'Bandwidth' },
    },
    {
      label: 'Throughput',
      tag: 'tradeoff',
      title: 'What you really get, and wobbly timing',
      body:
        '**Throughput** is the speed you actually get, and it’s always below the bandwidth. Extra labels, busy routers and Wi-Fi interference all eat some of it. **Jitter** is when the delay keeps changing: one message takes 20 ms, the next takes 90 ms. Downloads don’t mind. But video calls and games stutter, so they keep a small **buffer** (a few spare moments of data) to smooth things out.',
      analogy: 'Throughput is how fast you really drive in traffic, not the speed limit. Jitter is when some trips take 10 minutes and others take 40.',
      deeper:
        '- **Throughput** is the rate you actually achieve, always below bandwidth: headers, congestion, Wi-Fi interference and TCP’s window limit it. A single TCP flow can move at most *window ÷ RTT*, so high latency also caps throughput.\n- **Jitter** is the variation in latency from packet to packet, mostly from queuing. Downloads barely notice it, but voice calls, video and games stutter, so they use **jitter buffers**.',
      callout: { kind: 'warn', text: 'A connection that is usually quick but very bumpy can feel worse for a video call than one that is a bit slower but steady.' },
      scene: { bandwidth: 300, latency: 120, size: 10 },
      metrics: { Bandwidth: '300 Mbps', Latency: '120 ms' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Bandwidth** = how much data per second (the lanes).\n- **Latency** = how long the trip takes.\n- **Throughput** = what you really get. **Jitter** = how much the delay wobbles.\n- Delay comes from travel, loading, waiting in line and thinking time.\n- Small messages care about distance; big downloads care about bandwidth.\n- **RTT** is the trip there and back.',
      deeper:
        '- **Bandwidth** = pipe width (bits/s). **Latency** = pipe length (ms). **Throughput** = what you really get. **Jitter** = how much latency wobbles.\n- Delay = propagation + transmission + queuing + processing.\n- Light in fiber covers ~200 km per ms; distance has a hard cost.\n- Small requests are **latency-bound**; big transfers are **bandwidth-bound**.\n- RTT ≈ 2 × latency, and many operations cost several RTTs.',
      scene: { bandwidth: 100, latency: 40, size: 2 },
      metrics: { Bandwidth: '100 Mbps', Latency: '40 ms', 'Dominated by': 'depends on size' },
    },
  ],
  devNotes: [
    'Measure before optimising: `ping host` gives RTT, `curl -w "%{time_connect} %{time_starttransfer} %{time_total}\\n" -o /dev/null -s https://host` splits connect time from transfer time.',
    'Batch small calls: ten sequential API requests at 100 ms RTT cost a full second; one batched request or parallel requests cost about 100 ms.',
    'Deploy close to users (regions, CDNs, edge functions) and keep chatty services (app server and database) in the same region or availability zone.',
    'Reuse connections (keep-alive, pooling, HTTP/2) so you pay the TCP and TLS round trips once, not on every request.',
    'Test with realistic latency: Chrome DevTools throttling or `tc qdisc add dev eth0 root netem delay 100ms` on Linux.',
  ],
  interview: [
    {
      q: 'What is the difference between bandwidth and latency?',
      a: '**Bandwidth** is capacity: how many bits per second a link can carry. **Latency** is delay: how long a bit takes to travel end to end. Using a highway analogy, bandwidth is the number of lanes and latency is the length of the road. More lanes let more cars through per hour but do not get any one car there sooner.',
    },
    {
      q: 'Your API is slow for users in Australia but fine in the US, where it is hosted. Would more bandwidth help?',
      a: 'Probably not. API responses are small, so they are latency-bound. Sydney to the US is roughly 150–200 ms RTT, and each request may need several round trips (DNS, TCP, TLS, HTTP). Fixes: deploy in a nearby region or use an edge/CDN, reuse connections, cut sequential calls, and enable TLS 1.3 or HTTP/3 to save round trips.',
    },
    {
      q: 'Name the components of end-to-end delay.',
      a: '**Propagation** (distance ÷ signal speed), **transmission** (packet size ÷ link bandwidth), **queuing** (waiting in router buffers, which varies with load and causes jitter) and **processing** (header inspection and lookup, usually microseconds). They add up at every hop along the path.',
    },
    {
      q: 'What is jitter and which applications care about it?',
      a: '**Jitter** is the variation in packet delay over time, mostly caused by changing queue lengths. Real-time applications such as VoIP, video conferencing and online games care most, because packets must be played out at a steady pace. They use jitter buffers, which trade a little extra latency for smooth playback.',
    },
  ],
  pitfalls: [
    'Mixing up bits and bytes: a “100 Mbps” plan downloads at about 12.5 MB/s at best, not 100 MB/s.',
    'Assuming a faster plan fixes lag in games or calls. Those are dominated by latency and jitter, which bandwidth upgrades rarely change.',
    'Treating a speed-test result as your app’s throughput. Speed tests use nearby servers and many parallel connections; your single connection to a distant server will be slower.',
  ],
};

/* ───────────────────────── Lesson: Switching & topologies (topology) ───────────────────────── */
const SW_NODES = ['a', 'c', 'r1', 'r2', 'r3', 'r4', 'r5', 'b'];
const STAR_NODES = ['st', 'h1', 'h2', 'h3', 'h4'];
const BUS_NODES = ['b1', 'b2', 'b3', 'b4'];
const RING_NODES = ['g1', 'g2', 'g3', 'g4'];
const ALL_TOPO = [...STAR_NODES, ...BUS_NODES, ...RING_NODES];
const except = (keep: string[]) => [...SW_NODES, ...ALL_TOPO].filter((id) => !keep.includes(id));

const switchingTopologies: Lesson = {
  id: 'switching-and-topologies',
  title: 'Switching & Topologies',
  minutes: 11,
  level: 'Beginner',
  summary: 'How lots of people share the same network links, and the different shapes networks can be built in.',
  bigIdea: 'Sharing a network is like sharing roads: you can book a whole road just for yourself, or chop your stuff into small parcels that squeeze in between everyone else’s.',
  learn: [
    'Booking a path vs sending small parcels (circuit vs packet switching)',
    'What a packet is, and how routers pass it along',
    'Why the Internet chose packets',
    'Network shapes: star, bus, ring and mesh',
  ],
  visual: {
    type: 'topology',
    nodes: [
      // switching network
      { id: 'a', kind: 'laptop', x: 70, y: 110, label: 'Alice', info: 'A host sending data across the network.' },
      { id: 'c', kind: 'phone', x: 70, y: 330, label: 'Carol', info: 'Another host sharing the same network links.' },
      { id: 'r1', kind: 'router', x: 210, y: 110, label: 'R1', info: 'A router: receives packets, looks at the destination, forwards them on.' },
      { id: 'r2', kind: 'router', x: 210, y: 330, label: 'R2' },
      { id: 'r3', kind: 'router', x: 390, y: 110, label: 'R3' },
      { id: 'r4', kind: 'router', x: 390, y: 330, label: 'R4' },
      { id: 'r5', kind: 'router', x: 560, y: 220, label: 'R5' },
      { id: 'b', kind: 'server', x: 720, y: 220, label: 'Server', info: 'The destination host.' },
      // star
      { id: 'st', kind: 'switch', x: 400, y: 230, label: 'Switch', info: 'The hub of a star: every device has its own cable to it.' },
      { id: 'h1', kind: 'laptop', x: 400, y: 80, label: 'PC 1' },
      { id: 'h2', kind: 'laptop', x: 240, y: 230, label: 'PC 2' },
      { id: 'h3', kind: 'laptop', x: 560, y: 230, label: 'PC 3' },
      { id: 'h4', kind: 'host', x: 400, y: 370, label: 'Printer' },
      // bus
      { id: 'b1', kind: 'host', x: 160, y: 200, label: 'PC A' },
      { id: 'b2', kind: 'host', x: 320, y: 200, label: 'PC B' },
      { id: 'b3', kind: 'host', x: 480, y: 200, label: 'PC C' },
      { id: 'b4', kind: 'host', x: 640, y: 200, label: 'PC D' },
      // ring
      { id: 'g1', kind: 'router', x: 260, y: 100, label: 'Node 1' },
      { id: 'g2', kind: 'router', x: 540, y: 100, label: 'Node 2' },
      { id: 'g3', kind: 'router', x: 540, y: 330, label: 'Node 3' },
      { id: 'g4', kind: 'router', x: 260, y: 330, label: 'Node 4' },
    ],
    links: [
      { from: 'a', to: 'r1' },
      { from: 'c', to: 'r2' },
      { from: 'r1', to: 'r3' },
      { from: 'r1', to: 'r2' },
      { from: 'r2', to: 'r4' },
      { from: 'r3', to: 'r4' },
      { from: 'r3', to: 'r5' },
      { from: 'r4', to: 'r5' },
      { from: 'r5', to: 'b' },
      { from: 'st', to: 'h1' },
      { from: 'st', to: 'h2' },
      { from: 'st', to: 'h3' },
      { from: 'st', to: 'h4' },
      { from: 'b1', to: 'b2', label: 'shared coax' },
      { from: 'b2', to: 'b3', label: 'shared coax' },
      { from: 'b3', to: 'b4', label: 'shared coax' },
      { from: 'g1', to: 'g2' },
      { from: 'g2', to: 'g3' },
      { from: 'g3', to: 'g4' },
      { from: 'g4', to: 'g1' },
    ],
  },
  steps: [
    {
      label: 'Sharing',
      tag: 'problem',
      title: 'Lots of people, not many links',
      body:
        'Alice and Carol both want to reach the same server. We can’t lay a private cable from every device to every other device on Earth. That would be billions of cables! So everyone has to **share** the same links and routers. The big question is how to share them. There are two classic answers: **circuit switching** and **packet switching**.',
      analogy: 'It’s like a whole town sharing the same roads. Nobody gets a private road to every friend’s house.',
      deeper:
        'Alice and Carol both want to reach the server. You cannot run a private cable from every device to every other device on Earth, so users must **share** links and routers.\n\nThe big design question: how do you divide shared links between many conversations? There are two classic answers, **circuit switching** and **packet switching**.',
      scene: {
        hide: ALL_TOPO,
        active: ['a', 'c', 'b'],
        notes: [{ at: 'b', text: 'Both want to\ntalk to me', pos: 'bottom' }],
      },
    },
    {
      label: 'Circuit',
      tag: 'concept',
      title: 'Circuit switching: book the whole road',
      body:
        'Old telephone networks used **circuit switching**. Before you talk, the network books a path just for you, all the way to the other end. It stays yours for the whole call. Your voice flows smoothly and on time. But the path stays booked even when nobody is talking, so that space is wasted. And if one part breaks, the call drops.',
      analogy: 'Imagine closing a road just for your car for the whole day. Your trip is smooth, but the road sits empty while you’re parked, and nobody else can use it.',
      deeper:
        'The old telephone network used **circuit switching**. Before you talk, the network reserves a fixed slice of capacity on every link along one path, end to end, for the whole call.\n\nOnce set up, delivery is smooth and predictable. But the reservation is held even during silence, and if a link fails mid-call, the call drops.',
      callout: { kind: 'key', text: 'Circuit switching: book the path first, then talk. Your space is guaranteed, but unused space is wasted.' },
      scene: {
        hide: ALL_TOPO,
        active: ['a', 'r1', 'r3', 'r5', 'b'],
        dim: ['c', 'r2', 'r4'],
        hot: ['a-r1', 'r1-r3', 'r3-r5', 'r5-b'],
        notes: [{ at: 'r3', text: 'reserved for Alice\neven when silent', pos: 'top', tone: 'ctrl' }],
      },
    },
    {
      label: 'Packets',
      tag: 'concept',
      title: 'Packet switching: chop it into parcels',
      body:
        'With **packet switching**, your data is cut into small pieces called **packets**. Each packet carries a **header** (a label with the address it’s going to). Nothing is booked ahead of time. Alice’s and Carol’s packets take turns on the same links. Each router looks at each packet and sends it on its way. Links are only busy when there is real data to carry.',
      analogy: 'It’s like sending a big gift as lots of small parcels. Each parcel has an address label, and delivery vans carry everyone’s parcels on the same roads.',
      deeper:
        'With **packet switching**, data is split into small **packets** (typically up to 1,500 bytes). Each packet carries a **header** with its destination address, like a parcel label.\n\nNo reservation is made. Packets from Alice and Carol take turns on the same links, and each router forwards each packet on its own. Links are only busy when someone actually has data to send.',
      scene: {
        hide: ALL_TOPO,
        active: ['a', 'c'],
        packets: [
          { path: ['a', 'r1', 'r3', 'r5', 'b'], label: 'A1', tone: 'req' },
          { path: ['c', 'r2', 'r4', 'r5', 'b'], label: 'C1', tone: 'data', delay: 0.4 },
          { path: ['a', 'r1', 'r3', 'r5', 'b'], label: 'A2', tone: 'req', delay: 1.2 },
        ],
      },
    },
    {
      label: 'Store & fwd',
      tag: 'technique',
      title: 'Waiting in line at the router',
      body:
        'A router first **stores** a whole packet. Then it checks the address and **forwards** it to the next link. If packets arrive faster than the router can send them, they wait in a **queue** (a waiting line). Long lines mean extra delay. When the line is full, new packets get **dropped** (thrown away). That is normal, and other layers send them again.',
      analogy: 'Think of a parcel sorting office. Parcels pile up in a line. If the room gets totally full, new parcels are turned away and must be sent again.',
      deeper:
        'A router **stores** an entire packet, checks it, looks up the destination, then **forwards** it on the next link. Each hop adds a little transmission delay.\n\nWhen packets arrive faster than an outgoing link can send them, they wait in a **queue**. Queues cause variable delay (jitter), and when a queue is full, new packets are **dropped**. Loss is normal on the Internet; higher layers deal with it.',
      callout: { kind: 'warn', text: 'Packet switching makes no promises. Packets can be late, get lost, or arrive in the wrong order.' },
      scene: {
        hide: ALL_TOPO,
        active: ['r5'],
        packets: [
          { path: ['a', 'r1', 'r3', 'r5', 'b'], label: 'A3', tone: 'req' },
          { path: ['c', 'r2', 'r4', 'r5', 'b'], label: 'C2', tone: 'data' },
          { path: ['c', 'r2', 'r4', 'r5'], label: 'C3', tone: 'bad', delay: 0.3, lost: true },
        ],
        notes: [{ at: 'r5', text: 'queue full:\nC3 dropped', pos: 'bottom', tone: 'bad' }],
      },
    },
    {
      label: 'Why packets',
      tag: 'tradeoff',
      title: 'Why the Internet uses packet switching',
      body:
        'Computers send data in **bursts**: a web page loads in a flash, then nothing for a minute. Booking whole paths would waste most of the space. Packets let thousands of people share the same links. Packets are also tough. If router R3 breaks, the others simply send packets a different way. ARPANET, the Internet’s great-grandparent, was built on this idea in the late 1960s.',
      analogy: 'When one road is closed, the delivery vans just take a detour. The parcels still get there.',
      deeper:
        'Computer traffic is **bursty**: a web page loads in a flash, then nothing for a minute. Reserving circuits would waste most capacity. Packet switching lets thousands of users share links statistically.\n\nIt is also **resilient**. If R3 fails, routers simply send packets another way. The ARPANET, the Internet’s ancestor, was designed in the late 1960s around exactly this idea.',
      scene: {
        hide: ALL_TOPO,
        dim: ['r3'],
        active: ['r1', 'r2', 'r4'],
        hot: ['r1-r2', 'r2-r4', 'r4-r5'],
        packets: [{ path: ['a', 'r1', 'r2', 'r4', 'r5', 'b'], label: 'rerouted', tone: 'ok' }],
        notes: [{ at: 'r3', text: 'R3 down', pos: 'top', tone: 'bad' }],
      },
    },
    {
      label: 'Star',
      tag: 'concept',
      title: 'Star: everyone connects to the middle',
      body:
        'A **topology** is the shape of a network: who is wired to whom. In a **star**, every device has its own cable to one box in the middle, called a **switch**. Most homes and offices are built like this. If one cable breaks, only one device is affected. But if the middle box breaks, everyone is cut off.',
      analogy: 'It’s like a classroom where every student passes notes only through the teacher’s desk in the middle. It’s easy to organise, but if the teacher leaves, no notes get through.',
      deeper:
        'A **topology** is the shape of a network’s connections. In a **star**, every device has its own cable to a central switch (or every Wi-Fi client to an access point).\n\nThis is how almost every office and home LAN is built today. One broken cable affects only one device, and adding a device is easy. The catch: the central switch is a **single point of failure**.',
      callout: { kind: 'tip', text: 'Big networks are “stars of stars”: desk switches connect to floor switches, which connect to big central switches.' },
      scene: {
        hide: except(STAR_NODES),
        active: ['st'],
        packets: [{ path: ['h2', 'st', 'h3'], label: 'frame', tone: 'req' }],
      },
    },
    {
      label: 'Bus',
      tag: 'concept',
      title: 'Bus: one shared cable',
      body:
        'In a **bus**, every device clips onto one long shared cable. Early Ethernet worked this way in the 1980s. Everyone hears everything that is sent. If two devices talk at once, their signals crash together. That’s called a **collision**. A bus is cheap to set up, but one break stops everyone. Wi-Fi is a bit similar: everyone takes turns on one shared radio channel.',
      analogy: 'Imagine a class where everyone shouts messages down one hallway. Everybody hears every message, and if two people shout at once, nobody understands either one.',
      deeper:
        'In a **bus**, every device taps into one shared cable. Early Ethernet (10BASE2 coax in the 1980s and 90s) worked this way. Everything one device sends is heard by all, and if two talk at once their signals **collide**.\n\nCheap to wire, but one cable break takes down everyone and performance collapses as devices are added. Wi-Fi still behaves like a shared medium: one radio channel that everyone takes turns on.',
      scene: {
        hide: except(BUS_NODES),
        hot: ['b1-b2', 'b2-b3', 'b3-b4'],
        packets: [{ path: ['b1', 'b2', 'b3', 'b4'], label: 'heard by all', tone: 'data' }],
        notes: [{ at: 'b3', text: 'two senders at once\n= collision', pos: 'bottom', tone: 'bad' }],
      },
    },
    {
      label: 'Ring',
      tag: 'concept',
      title: 'Ring: pass it around the circle',
      body:
        'In a **ring**, each device links to exactly two neighbours, making a loop. Messages travel around the circle. Some old networks passed around a special “token”. Only the device holding it was allowed to send. Rings are rare in homes now. But phone companies still use double rings of fiber, so traffic can go the other way if one part is cut.',
      analogy: 'It’s like students sitting in a circle, passing a note to the next person. Only whoever holds the talking stick may add a message.',
      deeper:
        'In a **ring**, each node connects to exactly two neighbours, and data travels around the loop. Token Ring and FDDI LANs used this, passing a “token” that gave permission to send.\n\nRings are rare in LANs now, but carrier fiber networks still use them: a **dual ring** can send traffic the other way around if one span is cut, restoring service in about 50 ms.',
      scene: {
        hide: except(RING_NODES),
        hot: ['g1-g2', 'g2-g3'],
        packets: [{ path: ['g1', 'g2', 'g3'], label: 'token + data', tone: 'ctrl' }],
      },
    },
    {
      label: 'Mesh',
      tag: 'tradeoff',
      title: 'Mesh: lots of paths',
      body:
        'In a **mesh**, devices have many links, so there are several paths between any two points. Linking *everyone* to *everyone* gets costly fast: 10 devices would need 45 cables! So real networks use a **partial mesh**, with just enough spare paths. The middle of the Internet works like this. If one link fails, traffic simply takes another path.',
      analogy: 'Think of a city with lots of crossing streets. If one street is blocked, there’s always another way around.',
      deeper:
        'In a **mesh**, nodes have several links, so there are multiple paths between any two points. A **full mesh** connects every node to every other: *n(n−1)/2* links, so 10 nodes need 45 links. That gets expensive fast.\n\nThe Internet core and data-centre fabrics are **partial meshes**: enough redundancy that a failure just reroutes traffic. Real networks are **hybrids**: star LANs hanging off a meshed core.',
      callout: { kind: 'key', text: 'More links mean more backup paths and more room, but also more cost and more to look after.' },
      scene: {
        hide: ALL_TOPO,
        active: ['r1', 'r2', 'r3', 'r4', 'r5'],
        hot: ['r1-r3', 'r1-r2', 'r2-r4', 'r3-r4', 'r3-r5', 'r4-r5'],
        packets: [
          { path: ['a', 'r1', 'r3', 'r5', 'b'], label: 'path 1', tone: 'req' },
          { path: ['a', 'r1', 'r2', 'r4', 'r5', 'b'], label: 'path 2', tone: 'ok', delay: 0.6 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Circuit switching** books a whole path: smooth but wasteful.\n- **Packet switching** chops data into labelled parcels that share the links.\n- Routers **store and forward** packets; when their waiting line is full, some get dropped.\n- **Star** is used in homes and offices. **Bus** and **ring** are mostly old. **Mesh** gives backup paths.',
      deeper:
        '- **Circuit switching** reserves a path; predictable but wasteful.\n- **Packet switching** shares links packet by packet; efficient and resilient, but no guarantees.\n- Routers **store and forward**; full queues drop packets.\n- **Star** for LANs, **bus** and **ring** mostly historic, **mesh** for resilient cores.\n\nTry it: run `traceroute` twice to a distant host; the path can change between runs.',
      scene: {
        hide: ALL_TOPO,
        tables: [
          {
            title: 'Topologies at a glance',
            cols: ['Shape', 'Where today'],
            rows: [
              ['Star', 'Home/office LANs'],
              ['Bus', 'Legacy coax, Wi-Fi channel'],
              ['Ring', 'Carrier fiber rings'],
              ['Mesh', 'Internet core, data centres'],
            ],
            corner: 'br',
          },
        ],
      },
    },
  ],
  devNotes: [
    'Because the network is packet-switched, design for loss and delay: set timeouts, retry idempotent requests with exponential backoff and jitter.',
    'Variable delay is normal. Track latency percentiles (p50, p95, p99) rather than averages, since queuing creates long tails.',
    'When something “sometimes” fails between two services, run `mtr host` (Linux/macOS) or `pathping host` (Windows) to see per-hop loss.',
    'In the cloud, availability zones and multiple regions are a mesh-style answer to single points of failure; a single load balancer or database is your “star centre”.',
  ],
  interview: [
    {
      q: 'Compare circuit switching and packet switching.',
      a: '**Circuit switching** sets up a dedicated end-to-end path with reserved capacity before sending, giving predictable delay but wasting capacity when idle (classic telephony). **Packet switching** splits data into addressed packets forwarded independently over shared links, so it uses capacity efficiently and routes around failures, but offers no guarantees: delay varies and packets can be lost or reordered.',
    },
    {
      q: 'What does store-and-forward mean, and what delay does it add?',
      a: 'A store-and-forward device receives the entire packet before sending it on the next link, so it can check it and look up where to send it. Each hop adds a **transmission delay** of packet size ÷ link bandwidth, plus any queuing delay if the outgoing link is busy. If the queue overflows, packets are dropped.',
    },
    {
      q: 'Why are most LANs built as a star rather than a bus?',
      a: 'A star gives each device its own link to a switch, so a cable fault affects only that device, there are no collisions with full-duplex switched Ethernet, and it is easy to add or move devices. A bus shares one medium, so one break takes down everything and collisions grow with every device. The switch is a single point of failure, which larger networks address with redundancy.',
    },
  ],
  pitfalls: [
    'Thinking packets of one message always follow the same path. Each packet is forwarded independently, so paths can differ and packets can arrive out of order.',
    'Assuming packet loss means something is broken. Small amounts of loss are a normal part of packet switching and are how TCP detects congestion.',
    'Confusing physical and logical topology: a Wi-Fi network is physically a star around the AP but behaves like a shared bus on the radio channel.',
  ],
};

const chapter: Chapter = {
  id: 'foundations',
  num: 1,
  title: 'Foundations',
  blurb: 'What a network is, how fast it can really be, and how shared links carry everyone’s data.',
  lessons: [whatIsANetwork, bandwidthLatency, switchingTopologies],
  quiz: [
    {
      q: 'Which of these is a network device rather than a host?',
      options: ['A web server', 'A laptop', 'A router', 'A smart TV'],
      answer: 2,
      explain: 'Hosts create and consume data. A router exists only to forward packets between networks.',
    },
    {
      q: 'Your phone streaming audio to wireless earbuds over Bluetooth is an example of a…',
      options: ['PAN', 'LAN', 'MAN', 'WAN'],
      answer: 0,
      explain: 'A personal area network covers the few metres around one person, typically using Bluetooth.',
    },
    {
      q: 'Your app makes 20 small sequential API calls to a server with 150 ms RTT. Users say it is slow. What helps most?',
      options: [
        'Upgrading the server to a 10 Gbps network card',
        'Batching or parallelising the calls and moving the server closer to users',
        'Compressing the 2 KB responses',
        'Switching users to a faster home Internet plan',
      ],
      answer: 1,
      explain: 'Small requests are latency-bound: 20 × 150 ms is 3 s of pure waiting. Fewer round trips and shorter distance fix that; bandwidth does not.',
    },
    {
      q: 'Roughly how long does light take to travel 1,000 km through optical fiber?',
      options: ['0.05 ms', '50 ms', '0.5 ms', '5 ms'],
      answer: 3,
      explain: 'Light in fiber travels about 200,000 km/s, roughly 5 µs per km, so 1,000 km takes about 5 ms one way.',
    },
    {
      q: 'A 100 Mbps connection can download a file at most at about…',
      options: ['100 MB/s', '12.5 MB/s', '800 MB/s', '1 MB/s'],
      answer: 1,
      explain: 'Network speeds are in bits; divide by 8 for bytes. 100 Mbps ÷ 8 = 12.5 MB/s before protocol overhead.',
    },
    {
      q: 'Why did the Internet adopt packet switching instead of circuit switching?',
      options: [
        'It guarantees every packet arrives in order',
        'It was the only technology available in the 1960s',
        'Bursty data traffic shares links efficiently and packets can route around failures',
        'It removes the need for addresses',
      ],
      answer: 2,
      explain: 'Packet switching uses capacity only when there is data to send and lets routers pick another path when a link fails. It gives no ordering or delivery guarantees.',
    },
    {
      q: 'A video call stutters even though average latency is a low 20 ms. Which metric is most likely the culprit?',
      options: ['Bandwidth', 'Propagation delay', 'File size', 'Jitter'],
      answer: 3,
      explain: 'Jitter, the variation in delay between packets, disrupts real-time media even when the average latency is low.',
    },
  ],
  terms: {
    Mbps: { full: 'Megabits per second', desc: 'Millions of bits per second; divide by 8 for megabytes per second.' },
    Gbps: { full: 'Gigabits per second', desc: 'Billions of bits per second (1 Gbps = 1000 Mbps).' },
    MB: { full: 'Megabyte', desc: 'About a million bytes (8 million bits).' },
    KB: { full: 'Kilobyte', desc: 'About a thousand bytes.' },
    P2P: { full: 'Peer-to-Peer', desc: 'An architecture where every node can act as both client and server.' },
    WebRTC: { full: 'Web Real-Time Communication', desc: 'Browser APIs for direct peer-to-peer audio, video and data.' },
    FDDI: { full: 'Fiber Distributed Data Interface', desc: 'A 1990s 100 Mbps dual-ring fiber LAN technology.' },
    ARPANET: { full: 'Advanced Research Projects Agency Network', desc: 'The US research network (1969) that became the Internet.' },
  },
};

export default chapter;
