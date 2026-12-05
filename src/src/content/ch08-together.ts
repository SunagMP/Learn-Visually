import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: What happens when you type a URL ───────────────────────── */
const typeAUrl: Lesson = {
  id: 'type-a-url',
  title: 'What Happens When You Type a URL',
  minutes: 14,
  level: 'Intermediate',
  summary: 'The famous interview question, start to finish: every layer you have learned works together in about a quarter of a second.',
  bigIdea: 'Loading a web page is like ordering a pizza: you look up the shop’s number, call them, agree to talk privately, place your order, and the kitchen cooks and delivers it.',
  learn: [
    'How the browser reads what you typed and picks the safe HTTPS way',
    'How it finds the router’s and the website’s addresses before sending anything',
    'How the two quick handshakes (TCP and TLS) work and what they cost',
    'What happens on the server side: load balancer, app and database',
    'Why one page turns into dozens of requests, and how to read the timing chart',
  ],
  metrics: ['DNS', 'TCP', 'TLS', 'TTFB', 'Download', 'Total'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 80, y: 220, label: 'Browser', sub: '192.168.1.20', info: 'Your laptop running Chrome/Firefox. Holds a DNS cache, an HSTS list, a connection pool and an HTTP cache.' },
      { id: 'gw', kind: 'router', x: 210, y: 220, label: 'Home router', sub: '192.168.1.1', info: 'Default gateway. Does NAT so your private IP can reach the Internet.' },
      { id: 'net', kind: 'cloud', x: 350, y: 220, label: 'Internet', info: 'Your ISP and a handful of backbone networks. Routers forward on the destination IP only.' },
      { id: 'res', kind: 'dns', x: 350, y: 340, label: 'DNS resolver', sub: '1.1.1.1', info: 'Recursive resolver. On a cache miss it asks root, .com TLD and the authoritative servers for you.' },
      { id: 'lb', kind: 'lb', x: 500, y: 220, label: 'Load balancer', sub: '203.0.113.10', info: 'Terminates TLS and forwards the request to one healthy app server.' },
      { id: 'cdn', kind: 'cdn', x: 500, y: 340, label: 'CDN edge', sub: 'static.example.com', info: 'Serves images, CSS and JavaScript from a cache close to the user.' },
      { id: 'app', kind: 'server', x: 640, y: 220, label: 'App server', sub: '10.0.11.5', info: 'Runs the application code that builds the HTML for /cart.' },
      { id: 'db', kind: 'db', x: 640, y: 340, label: 'Database', sub: '10.0.12.8', info: 'Holds the cart rows. Lives on a private network, never exposed to the Internet.' },
    ],
    links: [
      { from: 'pc', to: 'gw', label: 'Wi-Fi' },
      { from: 'gw', to: 'net' },
      { from: 'net', to: 'res' },
      { from: 'net', to: 'lb' },
      { from: 'net', to: 'cdn' },
      { from: 'lb', to: 'app' },
      { from: 'app', to: 'db' },
    ],
  },
  steps: [
    {
      label: 'Parse',
      tag: 'problem',
      title: 'You type shop.example.com/cart and press Enter',
      body:
        'Before anything is sent, the browser works out what you meant. Is it a search, or a web address? It splits the address into parts: the safe `https` way, the site `shop.example.com`, and the page `/cart`.\n\nIt also checks its **HSTS** list (sites that said “always use the safe way”). If this site is on it, the browser uses `https` automatically.',
      analogy: 'It’s like deciding exactly which pizza you want, and remembering that this shop said “always use our secure order line”, before you even pick up the phone.',
      deeper:
        'Before any packet leaves, the browser decides what you meant. Is it a search term or a URL? It fills in the scheme and splits the URL into parts: **scheme** `https`, **host** `shop.example.com`, **port** 443 (implied), **path** `/cart`.\n\nIt also checks its **HSTS** list. If the site said “always use HTTPS” on a previous visit (or is on the preload list), a typed `http://` is upgraded to `https://` internally, with no insecure round trip.',
      callout: { kind: 'tip', text: 'A website turns on HSTS by sending a `Strict-Transport-Security` header with its pages.' },
      scene: {
        active: ['pc'],
        dim: ['gw', 'net', 'res', 'lb', 'cdn', 'app', 'db'],
        tables: [
          {
            title: 'Parsed URL',
            cols: ['Part', 'Value'],
            rows: [
              ['scheme', 'https (HSTS)'],
              ['host', 'shop.example.com'],
              ['port', '443'],
              ['path', '/cart'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Caches',
      tag: 'concept',
      title: 'Check what you already know',
      body:
        'The fastest message is the one you never send. So the browser first checks its memory. These saved copies are called **caches**. Does the browser already know this site’s number address? Does the computer? Is a fresh copy of the page already saved?\n\nIt might even have an open connection to this site already. Today everything misses, so we head out to the network.',
      analogy: 'It’s like checking the fridge for leftover pizza, and your notebook for the shop’s phone number, before calling anyone.',
      deeper:
        'The fastest request is the one you never send. The browser looks for the host’s IP in order:\n\n- the **browser’s DNS cache**\n- the **OS resolver cache** (and the `hosts` file)\n- the HTTP cache, in case the whole page is still fresh\n\nIt may also already hold an open connection to this host in its **connection pool**. Here everything misses, so we go to the network.',
      callout: { kind: 'tip', text: 'On Windows, `ipconfig /displaydns` shows the computer’s saved addresses. Chrome shows its own at `chrome://net-internals/#dns`.' },
      scene: {
        active: ['pc'],
        dim: ['lb', 'cdn', 'app', 'db'],
        notes: [{ at: 'pc', text: 'browser cache: miss\nOS cache: miss', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'ARP',
      tag: 'technique',
      title: 'Find the router next door',
      body:
        'The address-lookup server is outside your home network. So the message must first go to your **router** (the box that connects your home to the Internet). To send it there, the laptop needs the router’s **MAC address**, its hardware name tag.\n\nIf it doesn’t know it, the laptop uses **ARP** to ask everyone nearby: “Who is 192.168.1.1?” The router answers. This takes about a millisecond.',
      analogy: 'It’s like shouting down the hall of your apartment building, “Who is the doorman?” so you know who to hand your pizza order to.',
      deeper:
        'The resolver `1.1.1.1` is not on the local subnet, so the packet must go to the **default gateway** `192.168.1.1`. To build the Ethernet/Wi-Fi frame the laptop needs the gateway’s **MAC address**.\n\nIf it is not already in the ARP cache, the laptop broadcasts “who has 192.168.1.1?” and the router replies with its MAC. This takes about a millisecond and is cached for minutes.',
      callout: { kind: 'key', text: 'The IP address says where the message is finally going. The MAC address only says who gets it on the very next hop.' },
      scene: {
        active: ['pc', 'gw'],
        hot: ['pc-gw'],
        dim: ['lb', 'cdn', 'app', 'db', 'res'],
        packets: [
          { path: ['pc', 'gw'], label: 'ARP who-has .1?', tone: 'ctrl' },
          { path: ['gw', 'pc'], label: 'ARP is-at 3c:84…', tone: 'ctrl', delay: 1.3 },
        ],
      },
    },
    {
      label: 'DNS',
      tag: 'technique',
      title: 'Look up the phone number',
      body:
        'Now the laptop asks a **DNS resolver** (an address-lookup helper): “What is the number address for `shop.example.com`?” If the helper doesn’t know, it asks other servers, step by step.\n\nThe answer comes back: `203.0.113.10`. The laptop saves it for about 5 minutes. On the way out, your router swaps your home address for your public one. This all took 28 ms.',
      analogy: 'It’s like phoning directory enquiries to get the pizza shop’s number, then writing it on a sticky note for later.',
      deeper:
        'Now the laptop sends a UDP query to port 53 at the resolver: “A record for `shop.example.com`?” On a cold cache the resolver walks root → `.com` → `example.com`’s authoritative servers; usually much of that is cached.\n\nThe answer comes back: `203.0.113.10`, TTL 300 s. Both the OS and the browser cache it. On the way out, the home router NATs the source address to your public IP.',
      scene: {
        active: ['res'],
        hot: ['pc-gw', 'gw-net', 'net-res'],
        dim: ['lb', 'cdn', 'app', 'db'],
        packets: [
          { path: ['pc', 'gw', 'net', 'res'], label: 'A shop.example.com?', tone: 'req' },
          { path: ['res', 'net', 'gw', 'pc'], label: '203.0.113.10', tone: 'res', delay: 3.6 },
        ],
      },
      metrics: { DNS: '28 ms' },
    },
    {
      label: 'TCP',
      tag: 'technique',
      title: 'Say hello: the TCP handshake',
      body:
        'Next the browser opens a **TCP** connection (a reliable line for talking) to the site’s **load balancer**, a server that shares out visitors. It takes three quick messages: **SYN**, **SYN-ACK**, **ACK**. Think “hello”, “hello, I hear you”, “great, me too”.\n\nThat costs one round trip, here 35 ms. Some sites use a newer way, **QUIC**, that merges this step with the next.',
      analogy: 'It’s like calling the pizza shop: “Hello?” “Hi, I can hear you!” “Great, I can hear you too.” Now you can talk.',
      deeper:
        'The browser opens a TCP connection to `203.0.113.10:443` from a random ephemeral port. **SYN → SYN-ACK → ACK** costs one round trip, here 35 ms.\n\nModern browsers often race IPv6 and IPv4 (“Happy Eyeballs”) and use whichever connects first. If the site supports HTTP/3, the browser may use QUIC over UDP instead and merge this step with the next.',
      scene: {
        active: ['pc', 'lb'],
        hot: ['pc-gw', 'gw-net', 'net-lb'],
        dim: ['res', 'cdn', 'app', 'db'],
        packets: [
          { path: ['pc', 'gw', 'net', 'lb'], label: 'SYN', tone: 'ctrl' },
          { path: ['lb', 'net', 'gw', 'pc'], label: 'SYN-ACK', tone: 'ctrl', delay: 3.4 },
        ],
      },
      metrics: { TCP: '35 ms' },
    },
    {
      label: 'TLS',
      tag: 'technique',
      title: 'Agree on a secret code',
      body:
        'Now the browser and server set up **TLS**, the lock behind the padlock. The browser says hello and names the site it wants. The server replies with its **certificate**, a digital ID card.\n\nThe browser checks the ID card is real and has the right name. Then both sides agree on secret keys. With TLS 1.3, this takes just one more round trip.',
      analogy: 'It’s like the pizza shop proving it’s really them, and then you both agree on a secret word so nobody listening can understand your order.',
      deeper:
        'The browser sends a **ClientHello** with the **SNI** `shop.example.com`, supported ciphers, a key share, and **ALPN** offering `h2`. The load balancer replies with ServerHello, its key share, the **certificate** and Finished.\n\nThe browser verifies the certificate chain up to a trusted CA and checks that the name matches. Both sides derive session keys. TLS 1.3 needs one RTT (TLS 1.2 needed two).',
      callout: { kind: 'tip', text: 'Watch this step for real with `openssl s_client -connect shop.example.com:443 -servername shop.example.com`.' },
      scene: {
        active: ['pc', 'lb'],
        hot: ['pc-gw', 'gw-net', 'net-lb'],
        dim: ['res', 'cdn', 'app', 'db'],
        packets: [
          { path: ['pc', 'gw', 'net', 'lb'], label: 'ClientHello + SNI', tone: 'ctrl' },
          { path: ['lb', 'net', 'gw', 'pc'], label: 'ServerHello + cert', tone: 'ctrl', delay: 3.4 },
        ],
      },
      metrics: { TLS: '35 ms' },
    },
    {
      label: 'Request',
      tag: 'example',
      title: 'The order goes to the kitchen',
      body:
        'Now the browser sends its request: `GET /cart`, meaning “please show me my cart”. It includes a **cookie** (a small note that says who you are).\n\nThe load balancer unlocks the message and passes it to a free **app server**, the program that builds the page. The app then asks the **database** (where the data is stored) for the items in your cart.',
      analogy: 'It’s like the person on the phone writing down your order and handing it to a free cook. The cook then grabs the ingredients from the storeroom.',
      deeper:
        'Over the encrypted connection the browser sends `GET /cart` with headers: `Host`, `Cookie: session=…`, `Accept-Encoding: br, gzip`, `User-Agent`.\n\nThe load balancer decrypts it, picks a healthy app server, adds `X-Forwarded-For`, and forwards it over the private network. The app checks the session and runs a query like `SELECT * FROM cart_items WHERE user_id = 42` against the database.',
      scene: {
        active: ['lb', 'app', 'db'],
        hot: ['net-lb', 'lb-app', 'app-db'],
        dim: ['res', 'cdn'],
        packets: [
          { path: ['pc', 'gw', 'net', 'lb', 'app'], label: 'GET /cart', tone: 'req' },
          { path: ['app', 'db'], label: 'SELECT …', tone: 'data', delay: 4.6 },
        ],
      },
    },
    {
      label: 'Response',
      tag: 'example',
      title: 'First bite, then the rest',
      body:
        'The database answers in 8 ms. The app builds the page in about 50 ms. Then the reply travels back, starting with `200 OK`, meaning “here you go!”\n\n**TTFB** (time to first byte) is how long you wait for the first piece of the reply. It’s one round trip plus the server’s thinking time. Here it’s 95 ms. Then the rest of the page arrives.',
      analogy: 'It’s like waiting for the delivery driver to ring the bell (the first byte), and then carrying all the boxes inside (the download).',
      deeper:
        'The database answers in 8 ms, the app renders HTML in about 50 ms, and the response travels back: `HTTP/2 200`, `Content-Type: text/html`, `Content-Encoding: br`, plus `Set-Cookie` and `Cache-Control` headers.\n\n**TTFB** (time to first byte) is the wait from sending the request until the first response byte arrives: one RTT plus server time. Then the rest of the 60 KB body downloads.',
      callout: { kind: 'key', text: 'A slow first byte usually means a slow or far-away server. A slow download usually means a slow connection or a very big page.' },
      scene: {
        active: ['app', 'pc'],
        hot: ['app-db', 'lb-app', 'net-lb', 'gw-net', 'pc-gw'],
        dim: ['res', 'cdn'],
        packets: [
          { path: ['db', 'app'], label: '3 rows', tone: 'data' },
          { path: ['app', 'lb', 'net', 'gw', 'pc'], label: '200 OK (HTML)', tone: 'res', delay: 1.2 },
        ],
      },
      metrics: { TTFB: '95 ms', Download: '40 ms' },
    },
    {
      label: 'Render',
      tag: 'concept',
      title: 'One page, many more requests',
      body:
        'The browser reads the page and finds links to more things: styles, scripts and pictures. Each one is another request. Often they come from a **CDN**, a network of servers near you that keeps copies.\n\nA new site means another address lookup and more handshakes. **HTTP/2** sends many requests down one connection to save time. Meanwhile, the page is drawn on your screen.',
      analogy: 'It’s like the pizza arriving, and then drinks and dessert coming from a little shop just around the corner, so they get to you quickly.',
      deeper:
        'The browser parses the HTML into the **DOM** and finds `<link>`, `<script>` and `<img>` tags. Each one is another request, often to a different host such as `static.example.com` on a **CDN**, which means another DNS lookup, TCP and TLS handshake.\n\nHTTP/2 multiplexes many requests over one connection; `preconnect` hints and HTTP caching cut the rest. Meanwhile the page is laid out, painted and becomes interactive.',
      scene: {
        active: ['cdn', 'pc'],
        hot: ['net-cdn'],
        dim: ['res', 'app', 'db'],
        packets: [
          { path: ['pc', 'gw', 'net', 'cdn'], label: 'GET app.css', tone: 'req' },
          { path: ['pc', 'gw', 'net', 'cdn'], label: 'GET app.js', tone: 'req', delay: 0.6 },
          { path: ['cdn', 'net', 'gw', 'pc'], label: 'cache HIT', tone: 'res', delay: 3.6 },
        ],
        tables: [
          {
            title: 'Waterfall: GET /cart',
            cols: ['Phase', 'Time'],
            rows: [
              ['DNS', '28 ms'],
              ['TCP', '35 ms'],
              ['TLS', '35 ms'],
              ['TTFB', '95 ms'],
              ['Download', '40 ms'],
            ],
            hi: [3],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: every layer, in about 233 ms',
      body:
        '- **Browser**: read the address, pick HTTPS, check saved copies.\n- **Router**: find out who the router is (ARP).\n- **Address lookup**: name to number with DNS (28 ms).\n- **Handshakes**: TCP (35 ms), then TLS (35 ms).\n- **Request**: load balancer, app, database; first byte after 95 ms.\n- **Drawing**: more requests, often from a nearby CDN.',
      deeper:
        '- **Browser**: parse URL, HSTS, check caches.\n- **Link**: ARP for the gateway MAC.\n- **DNS**: name to IP via the resolver (28 ms).\n- **Transport and security**: TCP (35 ms) then TLS 1.3 (35 ms).\n- **HTTP**: request through the load balancer to app and database; TTFB 95 ms, download 40 ms.\n- **Render**: more requests, mostly served from a CDN.\n\nOpen DevTools → Network, click a request and read its **Timing** tab to see this waterfall for real.',
      scene: {
        active: ['pc', 'gw', 'res', 'lb', 'app', 'db', 'cdn'],
        hot: ['pc-gw', 'gw-net', 'net-lb', 'lb-app', 'app-db'],
      },
      metrics: { Total: '≈ 233 ms to HTML' },
    },
  ],
  devNotes: [
    'Reproduce the waterfall from the command line: `curl -w "dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\\n" -o /dev/null -s https://example.com`.',
    'Each extra hostname on a page costs a DNS lookup plus TCP and TLS handshakes; consolidate origins or add `<link rel="preconnect" href="https://static.example.com">`.',
    'Send `Strict-Transport-Security` on every HTTPS response so returning users skip the insecure HTTP redirect entirely.',
    'Watch server timing: add a `Server-Timing: db;dur=8, app;dur=50` header and DevTools shows the breakdown inside TTFB.',
  ],
  interview: [
    {
      q: 'What happens when you type a URL into the browser and press Enter?',
      a: 'The browser parses the URL and applies HSTS, then checks its caches. It resolves the host with DNS (ARP finds the gateway MAC so packets can leave the LAN), opens a TCP connection, negotiates TLS, and sends an HTTP request. A load balancer forwards it to an app server, which may query a database and returns HTML. The browser parses it, fetches CSS, JavaScript and images (often from a CDN) and renders the page.',
    },
    {
      q: 'Where does ARP fit in if the server is on the other side of the world?',
      a: 'ARP only resolves addresses on the local link. Because the destination is off-subnet, the laptop ARPs for its default gateway’s MAC and sends every frame to the router. Each router along the path does the same on its own link. The destination IP stays the same end to end while the MAC addresses change at every hop.',
    },
    {
      q: 'A page has a TTFB of 1.8 s but DNS, TCP and TLS are all fast. Where would you look?',
      a: 'TTFB is one round trip plus server processing, so with fast handshakes the time is spent server-side: slow database queries, calls to downstream services, cold starts, or a queue behind an overloaded pool. Check `Server-Timing` headers, distributed traces and slow-query logs, and compare TTFB from a host near the server to rule out the network.',
    },
  ],
  pitfalls: [
    'Thinking DNS is always involved on every request. Browser and OS caches usually answer, and a pooled connection skips DNS, TCP and TLS altogether.',
    'Forgetting that the HTML is only the first request; most of the load time is often the CSS, JavaScript and images that follow.',
    'Treating TTFB as a pure server metric. It includes a full network round trip, so a distant user sees a high TTFB from a fast server.',
  ],
};

/* ───────────────────────── Lesson: Troubleshooting toolkit ───────────────────────── */
const troubleshooting: Lesson = {
  id: 'troubleshooting-toolkit',
  title: 'The Troubleshooting Toolkit',
  minutes: 13,
  level: 'Intermediate',
  summary: '“The site is down” isn’t an answer. Check each layer from the bottom up, one simple test at a time, until you find the broken one.',
  bigIdea: 'Fixing a network problem is like finding out why you can’t visit a friend: check your car, your driveway, the roads, the address, the gate and the front door, in that order.',
  learn: [
    'A step-by-step method that turns “it’s broken” into the real cause',
    'Which command tests which part: ipconfig, ping, traceroute, dig, Test-NetConnection, curl',
    'What “refused”, “timeout”, “name not found” and certificate errors each mean',
    'How to check what is really listening on the server',
    'When to record the actual messages with a packet capture',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 80, y: 250, label: 'Your PC', sub: '192.168.1.20', info: 'Where you start: check its own IP, mask, gateway and DNS settings.' },
      { id: 'gw', kind: 'router', x: 210, y: 250, label: 'Gateway', sub: '192.168.1.1', info: 'First hop. If you cannot ping it, the problem is local: cable, Wi-Fi, VLAN or IP config.' },
      { id: 'isp', kind: 'isp', x: 350, y: 250, label: 'ISP / Internet', info: 'Everything between your router and the remote network. traceroute shows each hop.' },
      { id: 'dns', kind: 'dns', x: 350, y: 370, label: 'DNS resolver', sub: '1.1.1.1', info: 'Turns api.example.com into an IP. A wrong or missing record looks exactly like an outage.' },
      { id: 'fw', kind: 'firewall', x: 490, y: 250, label: 'Firewall', sub: 'allow 443', info: 'Cloud security group or corporate firewall. Dropped packets cause timeouts, not refusals.' },
      { id: 'srv', kind: 'server', x: 630, y: 250, label: 'api server', sub: '198.51.100.7', info: 'The target. Is the process running, and is it listening on the right address and port?' },
    ],
    links: [
      { from: 'pc', to: 'gw' },
      { from: 'gw', to: 'isp' },
      { from: 'isp', to: 'dns' },
      { from: 'isp', to: 'fw' },
      { from: 'fw', to: 'srv' },
    ],
  },
  steps: [
    {
      label: 'Method',
      tag: 'problem',
      title: 'The API is down! Where do I start?',
      body:
        'Guessing wastes hours. Instead, check things **from the bottom up**. Each test only makes sense if the one before it worked.\n\n- Do I have an address? Can I reach my router? The Internet?\n- Does the name turn into a number?\n- Is the door (port) open?\n- Does the app answer properly?\n\nThe first test that fails shows you where the problem is.',
      analogy: 'Imagine you can’t get to a friend’s house. You’d check: does my car start? Can I leave my driveway? Are the roads open? Do I have the right address? You check them in order.',
      deeper:
        'Random guessing wastes hours. Work through the layers **bottom-up**: every test only makes sense if the layer below it works.\n\n- Do I have an address? → reach my gateway? → reach the Internet?\n- Does the name resolve?\n- Is the port reachable?\n- Does the application answer correctly?\n\nThe first test that fails tells you which layer, and usually which team, owns the problem.',
      callout: { kind: 'key', text: 'Change one thing at a time and write down what you tried. Going step by step ends arguments quickly.' },
      scene: {
        active: ['pc', 'srv'],
        tables: [
          {
            title: 'Test each layer',
            cols: ['Layer', 'Tool'],
            rows: [
              ['Local config', 'ipconfig / ip addr'],
              ['Reachability', 'ping, tracert / mtr'],
              ['Name', 'nslookup / dig'],
              ['Port', 'Test-NetConnection / nc'],
              ['Application', 'curl -v'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'My IP',
      tag: 'technique',
      title: 'Step 1: is my computer set up right?',
      body:
        'Run `ipconfig /all` on Windows, or `ip addr` on Linux. Check four things: your **IP address** (your computer’s address), the **subnet mask** (the size of your local network), the **default gateway** (your router) and the **DNS servers** (address-lookup helpers).\n\nAn address starting with `169.254` is a warning sign. It means your computer never got a proper address, so nothing outside will work.',
      analogy: 'It’s like checking your car has fuel, keys and a map before you leave. Without them, you’re not going anywhere.',
      deeper:
        'Run `ipconfig /all` (Windows) or `ip addr` and `ip route` (Linux/macOS: `ifconfig`, `netstat -rn`). Check four things: an IP address, the subnet mask, a **default gateway** and DNS servers.\n\nAn address like `169.254.x.x` (**APIPA** or link-local) means DHCP failed: nothing beyond this machine will work. No default route means you can reach the LAN only.',
      scene: {
        active: ['pc'],
        dim: ['gw', 'isp', 'dns', 'fw', 'srv'],
        notes: [{ at: 'pc', text: 'IPv4 192.168.1.20/24\nGateway 192.168.1.1', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Gateway',
      tag: 'technique',
      title: 'Step 2: ping the router',
      body:
        '`ping 192.168.1.1` sends a tiny “are you there?” message to your router. Quick replies, in 1 to 5 ms, mean your Wi-Fi or cable works fine.\n\nIf it fails, stop and fix things here. Reconnect the Wi-Fi or check the cable. Run `arp -a` to see if your computer even found the router. Nothing further can work until this does.',
      analogy: 'It’s like checking you can drive to the end of your own driveway. If the gate is stuck, there’s no point checking the motorway.',
      deeper:
        '`ping 192.168.1.1` tests the local link and the first hop. Replies in 1–5 ms mean your Wi-Fi or cable, VLAN and IP settings are fine.\n\nIf it fails, stop and fix things here: reconnect Wi-Fi, check the cable, run `arp -a` to see whether the gateway’s MAC was learned at all. Nothing further up the stack can work until this does.',
      scene: {
        active: ['pc', 'gw'],
        hot: ['pc-gw'],
        dim: ['isp', 'dns', 'fw', 'srv'],
        packets: [
          { path: ['pc', 'gw'], label: 'ICMP echo', tone: 'req' },
          { path: ['gw', 'pc'], label: 'reply 2 ms', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Internet',
      tag: 'technique',
      title: 'Step 3: reach the Internet by number',
      body:
        'Now try `ping 1.1.1.1`. Use a **number address, not a name**. That way you test the roads without needing the address book. A reply means your router and internet provider are working.\n\nThen `tracert` (Windows) or `traceroute` (Linux) lists every **router** along the way. If the hops turn into `* * *` and never come back, that’s where messages stop.',
      analogy: 'It’s like driving towards town and noting each town you pass. If the list stops at one bridge, that’s probably where the road is closed.',
      deeper:
        'Now `ping 1.1.1.1`, an **IP address, not a name**. That separates routing from DNS. A reply means your router, NAT and ISP are working.\n\nThen `tracert 198.51.100.7` (Windows) or `traceroute` / `mtr` (Linux) lists each router on the path. Where the hops turn into `* * *` and stay that way is where packets stop.',
      callout: { kind: 'warn', text: 'Lots of servers ignore ping on purpose, so a failed ping doesn’t prove a server is down. And a single `* * *` in the middle is often just a router that doesn’t reply to these tests.' },
      scene: {
        active: ['isp'],
        hot: ['pc-gw', 'gw-isp'],
        dim: ['dns', 'srv'],
        packets: [
          { path: ['pc', 'gw', 'isp'], label: 'ping 1.1.1.1', tone: 'req' },
          { path: ['isp', 'gw', 'pc'], label: 'reply 14 ms', tone: 'res', delay: 2.4 },
        ],
        tables: [
          {
            title: 'tracert 198.51.100.7',
            cols: ['Hop', 'Address', 'RTT'],
            rows: [
              ['1', '192.168.1.1', '2 ms'],
              ['2', '10.20.0.1 (ISP)', '9 ms'],
              ['3', '72.14.215.1', '15 ms'],
              ['4', '* * *', 'timeout'],
            ],
            hi: [3],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'DNS',
      tag: 'technique',
      title: 'Step 4: does the name turn into a number?',
      body:
        'Run `nslookup api.example.com` to ask **DNS** (the Internet’s address book). Read the answer carefully:\n\n- **NXDOMAIN**: that name doesn’t exist. Maybe a typo.\n- **SERVFAIL** or no reply: the address book itself is broken.\n- **A wrong number**: an old saved copy or a wrong entry.\n\nTry a public one too, like `1.1.1.1`. Different answers point at your local one.',
      analogy: 'It’s like looking up your friend’s address. Maybe they’re not listed, maybe the phone book is missing, or maybe it still shows their old house.',
      deeper:
        '`nslookup api.example.com` or `dig api.example.com +short`. Read the result carefully:\n\n- **NXDOMAIN**: the name does not exist. Typo or missing record.\n- **SERVFAIL** or timeout: the resolver or the authoritative servers are broken.\n- **A wrong IP**: a stale cache, an old record, or a `hosts` file entry.\n\nCompare with a public resolver: `dig @1.1.1.1 api.example.com`. Different answers point at your local resolver or cache.',
      scene: {
        active: ['dns'],
        hot: ['pc-gw', 'gw-isp', 'isp-dns'],
        dim: ['fw', 'srv'],
        packets: [
          { path: ['pc', 'gw', 'isp', 'dns'], label: 'A api.example.com?', tone: 'req' },
          { path: ['dns', 'isp', 'gw', 'pc'], label: '198.51.100.7', tone: 'res', delay: 3.6 },
        ],
      },
    },
    {
      label: 'Port',
      tag: 'technique',
      title: 'Step 5: is the door open?',
      body:
        'Ping and DNS can both work while the service still can’t be reached. So test the actual **port** (door number) the app uses:\n\n- Windows: `Test-NetConnection api.example.com -Port 443`\n- Linux or Mac: `nc -vz api.example.com 443`\n\n**Refused** means the computer answered “nobody’s here”. **Timeout** means nothing answered at all, usually because a **firewall** (a traffic guard) quietly threw the message away.',
      analogy: 'Refused is like knocking and someone shouting “nobody lives here!” Timeout is like a guard at the gate quietly ignoring you, so you just stand there waiting.',
      deeper:
        'Ping and DNS can both work while the service is unreachable. Test the TCP port itself:\n\n- Windows: `Test-NetConnection api.example.com -Port 443`\n- Linux/macOS: `nc -vz api.example.com 443` (or the old `telnet host 443`)\n\n**Refused** means the host answered with a RST, so nothing is listening there. **Timeout** means something silently dropped the SYN, which is nearly always a firewall or security group.',
      callout: { kind: 'key', text: 'Refused: you reached the computer, but nothing is using that door. Timeout: something in between is quietly blocking you.' },
      scene: {
        active: ['fw'],
        hot: ['isp-fw'],
        dim: ['dns'],
        packets: [{ path: ['pc', 'gw', 'isp', 'fw'], label: 'SYN :443', tone: 'req', lost: true }],
        notes: [{ at: 'fw', text: 'dropped: no allow rule\n→ client sees timeout', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Listening',
      tag: 'technique',
      title: 'Step 6: on the server, who is listening?',
      body:
        'Log in to the server and run `ss -tlnp` (Linux) or `netstat -ano` (Windows). It lists the programs waiting for visitors. Check the port and the **address**:\n\n- `127.0.0.1:8080`: only listens to itself. Outsiders can’t reach it.\n- `0.0.0.0:8080`: listens to everyone.\n\nIf it works from the server itself but not from outside, check this setting and the firewalls.',
      analogy: 'It’s like your friend being home but only listening at the back door, from inside the house. Knock on the front door and nobody hears you.',
      deeper:
        'Log in to the server and run `ss -tlnp` (Linux) or `netstat -ano | findstr LISTEN` (Windows). Look for the port and, just as important, the **address**:\n\n- `127.0.0.1:8080`: listening on localhost only, unreachable from outside.\n- `0.0.0.0:8080` or `[::]:8080`: listening on all interfaces.\n\nAlso test from the server itself with `curl localhost:8080`. If that works but remote access does not, the problem is the bind address, a host firewall, or the network in between.',
      scene: {
        active: ['srv'],
        dim: ['pc', 'gw', 'isp', 'dns'],
        tables: [
          {
            title: 'ss -tlnp',
            cols: ['Local address', 'Process'],
            rows: [
              ['0.0.0.0:22', 'sshd'],
              ['127.0.0.1:8080', 'node'],
              ['0.0.0.0:443', 'nginx'],
            ],
            hi: [1],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'curl',
      tag: 'technique',
      title: 'Step 7: talk to the application with curl -v',
      body:
        '`curl -v https://api.example.com/health` talks to the app and shows everything it does. You can see which address it used, the certificate check and the reply code.\n\n- Certificate error: expired, wrong name, or a missing piece.\n- **502** or **504**: the middleman is fine, but the app behind it isn’t.\n- **401** or **403**: you reached the app, but it said no.',
      analogy: 'It’s like finally knocking on the front door and hearing exactly what is said: “Come in”, “Wrong house”, or “The person you want is ill today.”',
      deeper:
        '`curl -v https://api.example.com/health` shows everything: which IP it connected to, the TLS handshake and certificate, the request headers, and the status line.\n\n- Certificate errors: expired, wrong name, or a missing intermediate.\n- **502/504** from a proxy: the proxy is fine, the backend behind it is not.\n- **401/403**: you reached the app; it rejected you.\n\nTo test one backend directly, bypass DNS with `curl --resolve api.example.com:443:198.51.100.7 https://api.example.com/`.',
      scene: {
        active: ['srv', 'pc'],
        hot: ['pc-gw', 'gw-isp', 'isp-fw', 'fw-srv'],
        dim: ['dns'],
        packets: [
          { path: ['pc', 'gw', 'isp', 'fw', 'srv'], label: 'GET /health', tone: 'req' },
          { path: ['srv', 'fw', 'isp', 'gw', 'pc'], label: 'HTTP/2 503', tone: 'bad', delay: 4.6 },
        ],
      },
    },
    {
      label: 'Capture',
      tag: 'technique',
      title: 'When tools disagree, record the messages',
      body:
        'Sometimes every test looks fine, but the app still fails. Then look at the real messages. **tcpdump** (on servers) or **Wireshark** (on desktops) records every message sent and received.\n\nYou can search for messages that hang up the call, or ones that had to be sent twice. Record on **both** ends. If a message leaves but never arrives, the problem is in the middle.',
      analogy: 'It’s like putting a camera at your front door and at your friend’s door. If one shows you leaving but the other never sees you arrive, something went wrong on the road.',
      deeper:
        'When every tool looks fine but the app still fails, look at the actual packets. `tcpdump -i any -nn port 443` on a server, or **Wireshark** on a desktop, shows exactly what was sent and what came back.\n\nUseful filters: `tcp.flags.reset == 1` (who is sending RSTs?), `tcp.analysis.retransmission` (packet loss), `dns` (what was really asked?). Capture on **both** ends: if the SYN leaves the client but never reaches the server, the problem is in the middle.',
      callout: { kind: 'tip', text: 'Save recordings with `tcpdump -w trace.pcap` and open them later in Wireshark. Keep them private: they can contain passwords and login cookies.' },
      scene: {
        active: ['pc', 'srv'],
        hot: ['pc-gw', 'gw-isp', 'isp-fw', 'fw-srv'],
        packets: [
          { path: ['pc', 'gw', 'isp', 'fw', 'srv'], label: 'SYN', tone: 'ctrl' },
          { path: ['srv', 'fw', 'isp', 'gw', 'pc'], label: 'RST', tone: 'bad', delay: 4.6 },
        ],
        notes: [
          { at: 'pc', text: 'tcpdump here…', pos: 'bottom' },
          { at: 'srv', text: '…and here', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap: symptom → likely cause',
      body:
        '- Climb the steps: **setup → router → Internet → name → door → app**.\n- Stop at the first test that fails. That’s your problem layer.\n- **Refused** means nothing is listening. **Timeout** means a firewall is blocking.\n- The table shows the most common errors and their usual causes.',
      deeper:
        'Climb the layers: **config → gateway → Internet → DNS → port → application**, and stop at the first failure.\n\nThe table maps the errors you will meet most often to where they usually come from. Memorise it and most “the network is broken” tickets take minutes, not hours.',
      scene: {
        active: ['pc', 'gw', 'isp', 'dns', 'fw', 'srv'],
        tables: [
          {
            title: 'Symptom → likely cause',
            cols: ['Symptom', 'Likely cause'],
            rows: [
              ['169.254.x.x address', 'DHCP failed'],
              ['ping IP ok, name fails', 'DNS'],
              ['ECONNREFUSED', 'nothing listening / wrong port'],
              ['connect timeout', 'firewall / security group'],
              ['cert error', 'expired cert / wrong name'],
              ['502 / 504', 'backend down or slow'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
  ],
  devNotes: [
    'Log the error class, not just “request failed”: refused, timeout, DNS failure (`ENOTFOUND`/`EAI_AGAIN`) and TLS errors point to completely different owners.',
    'In containers, tools are often missing; `kubectl debug` or a `nicolaka/netshoot` image gives you `dig`, `curl`, `tcpdump` and `mtr` next to your app.',
    'Always set explicit connect and read timeouts in HTTP and database clients so a black-holed packet fails in seconds, not minutes.',
    '`curl -w` with `%{time_namelookup}`, `%{time_connect}` and `%{time_starttransfer}` tells you which phase is slow without opening a browser.',
  ],
  interview: [
    {
      q: 'A user says “the website is down.” How do you troubleshoot it?',
      a: 'Bottom-up. Check the client’s IP config, ping the gateway, ping a public IP to confirm Internet access, then resolve the site’s name with `dig` or `nslookup`. Test the TCP port with `Test-NetConnection` or `nc`, then `curl -v` the URL to see TLS and the HTTP status. The first failing step identifies the layer: local network, ISP, DNS, firewall, or the application.',
    },
    {
      q: 'Ping to a server fails but the website loads. How?',
      a: 'Ping uses ICMP, which many firewalls and cloud security groups block, while HTTPS uses TCP port 443, which is allowed. Ping only proves ICMP reachability. To test a web service, test its actual port with `nc -vz host 443` or `curl`, not ping.',
    },
    {
      q: 'Your service works with `curl localhost:8080` on the server but not from another machine. What do you check?',
      a: 'First the bind address with `ss -tlnp`: if it shows `127.0.0.1:8080`, the app only accepts local connections and must bind to `0.0.0.0`. Then the host firewall (`ufw`, `iptables`, Windows Firewall), then the cloud security group or network ACL. A timeout from outside suggests a firewall; refused suggests the bind address or port.',
    },
    {
      q: 'What does traceroute actually do?',
      a: 'It sends probes with increasing TTL values: 1, 2, 3 and so on. Each router that decrements the TTL to zero discards the probe and sends back an ICMP Time Exceeded message, revealing its address and the round-trip time. Windows `tracert` uses ICMP echo; Linux `traceroute` uses UDP by default. `mtr` repeats this continuously to show loss per hop.',
    },
  ],
  pitfalls: [
    'Starting at the top with application logs when the laptop does not even have an IP address.',
    'Concluding a server is down because ping fails; ICMP is commonly blocked.',
    'Reading a single `* * *` hop in traceroute as the failure point; only a run of timeouts that never recovers matters.',
    'Testing by hostname while debugging connectivity, so a DNS problem hides behind what looks like a routing problem.',
  ],
};

const chapter: Chapter = {
  id: 'together',
  num: 8,
  title: 'Putting It Together',
  blurb: 'Follow one page load through every layer, then learn a methodical way to debug any network problem.',
  lessons: [typeAUrl, troubleshooting],
  quiz: [
    {
      q: 'You type `http://bank.example` but the browser goes straight to `https://` without ever contacting port 80. What made that happen?',
      options: ['A 301 redirect from the server', 'The bank’s DNS record', 'HSTS stored or preloaded in the browser', 'TLS session resumption'],
      answer: 2,
      explain: 'HSTS tells the browser to upgrade to HTTPS internally, so no plain-HTTP request is sent. A 301 redirect would still require a first insecure request.',
    },
    {
      q: 'When your laptop sends a packet to a server in another country, whose MAC address goes in the destination field of the frame?',
      options: ['The default gateway’s', 'The remote server’s', 'The DNS resolver’s', 'The broadcast address ff:ff:ff:ff:ff:ff'],
      answer: 0,
      explain: 'Frames only travel one link. Off-subnet traffic is framed to the default gateway’s MAC, which the laptop learns via ARP.',
    },
    {
      q: 'In a browser waterfall, DNS is 20 ms, TCP 30 ms, TLS 30 ms, and TTFB 1,400 ms. What is the most likely bottleneck?',
      options: ['DNS resolution', 'Server-side processing', 'The TLS handshake', 'Client bandwidth'],
      answer: 1,
      explain: 'TTFB is one round trip plus server time. With a 30 ms RTT, nearly all of the 1.4 s is spent inside the server or its dependencies.',
    },
    {
      q: '`ping 1.1.1.1` works but `ping google.com` says “could not find host”. Which layer is broken?',
      options: ['Physical link', 'Default gateway', 'TCP', 'DNS'],
      answer: 3,
      explain: 'Reaching an IP proves routing works. Failing to resolve the name isolates the problem to DNS configuration or the resolver.',
    },
    {
      q: 'Your app gets `ECONNREFUSED` connecting to `10.0.2.15:5432`. What does that tell you?',
      options: [
        'A firewall is silently dropping the packets',
        'The host is reachable but nothing is listening on that port',
        'The DNS name does not exist',
        'The TLS certificate has expired',
      ],
      answer: 1,
      explain: 'Refused means the host replied with a TCP RST. A firewall that drops packets produces a timeout instead.',
    },
    {
      q: 'On the server, `ss -tlnp` shows `127.0.0.1:3000 node`. Remote clients time out or get refused. What is the fix?',
      options: ['Bind the app to 0.0.0.0 (or the server’s IP)', 'Open port 3000 on the client', 'Flush the DNS cache', 'Increase the TCP window'],
      answer: 0,
      explain: 'A socket bound to 127.0.0.1 only accepts connections from the same machine. Binding to 0.0.0.0 listens on all interfaces.',
    },
    {
      q: 'Which tool would you use to see each router hop and the loss at each one, updated continuously?',
      options: ['nslookup', 'arp -a', 'netstat', 'mtr'],
      answer: 3,
      explain: '`mtr` combines ping and traceroute, probing each hop repeatedly and showing loss and latency per hop.',
    },
  ],
  terms: {
    TTFB: { full: 'Time To First Byte', desc: 'Time from sending a request until the first byte of the response arrives: one round trip plus server processing.' },
    APIPA: { full: 'Automatic Private IP Addressing', desc: 'A 169.254.x.x address a host gives itself when DHCP fails; a clear sign the machine has no working network config.' },
    DOM: { full: 'Document Object Model', desc: 'The browser’s in-memory tree of the parsed HTML page that scripts read and change.' },
    CSS: { full: 'Cascading Style Sheets', desc: 'The language that styles web pages; each stylesheet is a separate request the page must fetch.' },
  },
};

export default chapter;
