import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: TLS handshake (sequence) ───────────────────────── */
const tlsHandshake: Lesson = {
  id: 'tls-handshake',
  title: 'The TLS 1.3 Handshake',
  minutes: 14,
  level: 'Intermediate',
  summary: 'The little padlock in your browser means two things: nobody can read your messages, and the website has proven who it is. It all takes just one quick back-and-forth.',
  bigIdea: 'TLS is like passing notes in class in a secret code: you and your friend agree on the code without anyone overhearing, and a teacher-signed ID card proves your friend is really your friend.',
  learn: [
    'Why sending messages without a lock is risky on shared Wi-Fi',
    'The two kinds of secret codes, and why TLS uses both',
    'What the browser and server say in their first “hello” messages',
    'How a certificate proves a website is really who it says',
    'How to watch a real handshake with one command',
  ],
  metrics: ['RTT', 'Encrypted?', 'Identity'],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'c', label: 'Browser', kind: 'laptop' },
      { id: 's', label: 'shop.example.com', kind: 'server' },
    ],
    messages: [
      { from: 'c', to: 's', label: 'TCP connected (1 RTT)', tone: 'ctrl', note: true },
      { from: 'c', to: 's', label: 'ClientHello', tone: 'ctrl', detail: 'SNI, ALPN h2, ciphers, key share' },
      { from: 's', to: 'c', label: 'ServerHello + key share', tone: 'ctrl', detail: 'cipher chosen → both derive keys' },
      { from: 's', to: 'c', label: '🔒 Certificate + Verify', tone: 'res', detail: 'chain to a trusted CA, signed proof' },
      { from: 's', to: 'c', label: '🔒 Finished', tone: 'ok', detail: 'MAC over the whole handshake' },
      { from: 'c', to: 's', label: '🔒 Finished + GET /', tone: 'req', detail: 'app data after just 1 RTT' },
      { from: 's', to: 'c', label: '🔒 200 OK', tone: 'res', detail: 'AES-GCM / ChaCha20 encrypted' },
      { from: 'c', to: 's', label: 'Later: resume with PSK ticket', tone: 'ctrl', note: true },
      { from: 'c', to: 's', label: 'ClientHello + early data', tone: 'data', detail: '0-RTT: GET sent immediately (replayable)' },
    ],
  },
  steps: [
    {
      label: 'Why',
      tag: 'problem',
      title: 'No lock means anyone can read it',
      body:
        'Plain **HTTP** (the basic way web pages travel) sends your messages as readable text. Anyone along the way could peek, like someone on café Wi-Fi. They could read your password. They could even change the page you see!\n\n**TLS** (the lock behind the padlock icon) promises three things:\n\n- Nobody else can **read** it.\n- Nobody can **change** it without being caught.\n- You are talking to the **real** website.',
      analogy: 'Imagine passing a note across the classroom with no envelope. Every kid it passes through can read it, or scribble on it before it reaches your friend.',
      deeper:
        'Plain HTTP travels as readable text. Anyone on the path (the café Wi-Fi, a compromised router, an ISP) can **read** your password and session cookie, and even **modify** the page, for example by injecting a script.\n\nTLS gives us three guarantees:\n\n- **Confidentiality**: nobody else can read it.\n- **Integrity**: nobody can change it undetected.\n- **Authentication**: you are really talking to `shop.example.com`.',
      scene: { upTo: 0 },
      metrics: { 'Encrypted?': 'no' },
    },
    {
      label: 'Crypto 101',
      tag: 'concept',
      title: 'Two kinds of secret codes',
      body:
        'There are two kinds of secret codes. **Symmetric** codes use one shared key to lock and unlock. They are super fast. But how do you share the key without anyone overhearing?\n\n**Asymmetric** codes use a pair of keys: a **public key** anyone can see, and a **private key** kept secret. They are slow, but they let strangers agree on a key safely. TLS uses the slow kind briefly, then switches to the fast kind.',
      analogy: 'Think of a mailbox. Anyone can drop a note in through the slot (the public key), but only the owner has the key to open it (the private key).',
      deeper:
        '**Symmetric** crypto (AES, ChaCha20) uses one shared key to encrypt and decrypt. It is extremely fast, but how do two strangers agree on a key without anyone overhearing it?\n\n**Asymmetric** crypto uses a key *pair*: a public key anyone can see and a private key that never leaves the server. It is slow, but it enables **key exchange** (ECDHE) and **digital signatures**. TLS uses asymmetric crypto for a moment to agree on keys, then switches to fast symmetric encryption.',
      callout: { kind: 'key', text: 'Slow asymmetric codes: agree on a key and prove who you are. Fast symmetric codes: lock the actual messages.' },
      scene: { upTo: 1 },
      metrics: { RTT: '1 (TCP)' },
    },
    {
      label: 'ClientHello',
      tag: 'technique',
      title: 'Hello! Here’s what I can do',
      body:
        'The browser speaks first with a **ClientHello**, a “hello” message. It lists:\n\n- the secret codes it knows (**cipher suites**)\n- the website name it wants (**SNI**), because one server can host many sites\n- the languages it speaks, like `h2` (**ALPN**)\n- its half of a key puzzle (a **key share**), sent early to save time',
      analogy: 'It’s like starting a secret note to a new friend: “Hi, it’s me. I know these codes, I want to reach Sam, and here is my half of our secret puzzle.”',
      deeper:
        'The browser opens with a **ClientHello** containing:\n\n- supported **cipher suites** (e.g. `TLS_AES_128_GCM_SHA256`)\n- **SNI**: the hostname it wants, so one IP can serve many sites with different certificates\n- **ALPN**: the app protocols it speaks (`h2`, `http/1.1`)\n- a **key share**: its half of an ECDHE exchange (X25519, in 2026 often combined with a post-quantum key exchange), sent *up front* as a guess.',
      callout: { kind: 'warn', text: 'The website name (SNI) is not hidden, so people watching can see which site you visit. A newer feature called ECH hides it, but not every site uses it yet.' },
      scene: { upTo: 2 },
    },
    {
      label: 'ServerHello',
      tag: 'technique',
      title: 'Both sides now share a secret',
      body:
        'The server picks a code and sends back its own **key share**. Now comes a clever trick. Each side mixes its own secret with the other side’s public share. Both end up with the **same secret key**. Yet that key never travelled across the network!\n\nFrom here on, everything is **encrypted** (scrambled so only they can read it). Each connection gets a brand-new key, so today’s messages stay safe later too.',
      analogy: 'Imagine you and your friend each stir a secret colour into a pot of paint, swap pots, and add your secret colour again. You both end up with the same final colour, but anyone watching only saw the in-between pots.',
      deeper:
        'The server picks a cipher suite and replies with its own **key share**. Now comes the magic of Diffie-Hellman: each side combines *its private value* with *the other’s public share* and both arrive at the **same secret**, which never crossed the wire.\n\nFrom this point everything is **encrypted**. Because the keys are fresh for every connection, stealing the server’s private key later can’t decrypt today’s traffic (**forward secrecy**).',
      scene: { upTo: 3 },
      metrics: { 'Encrypted?': 'from here on' },
    },
    {
      label: 'Certificate',
      tag: 'concept',
      title: 'Prove who you are',
      body:
        'A secret chat with the wrong person is no good. So the server sends its **certificate**, a digital ID card. It shows the website’s name and public key. A trusted group called a **CA** (Certificate Authority) has signed it.\n\nThe server then signs the chat so far with its private key. That proves the ID card is really its own. Your browser checks the name, the dates and the signature.',
      analogy: 'It’s like your note-passing friend showing a school ID card signed by the head teacher, then signing their name so you can see it matches the card.',
      deeper:
        'Encryption with an impostor is useless, so the server sends its **certificate**: its public key and hostnames, signed by a **CA**. Then **CertificateVerify**: a signature over the handshake made with its private key, proving it actually *owns* that certificate.\n\nThe browser checks that the name matches the SNI, that the dates are valid, and that the signature chain leads to a trusted root.',
      scene: { upTo: 4 },
      metrics: { Identity: 'checking…' },
    },
    {
      label: 'CA chain',
      tag: 'concept',
      title: 'A chain of trust',
      body:
        'Your computer comes with a list of about 150 trusted **root CAs**, the “head teachers” of the web. Roots sign **intermediate** CAs. Intermediates sign website certificates.\n\nSo the chain goes: root → intermediate → website. The server must send its own certificate **and** the intermediate. If it forgets the middle one, some apps can’t connect, even when a browser can.',
      analogy: 'Think of a permission slip signed by your class teacher, who was approved by the head teacher. If the class teacher’s approval is missing, the office can’t be sure the slip is real.',
      deeper:
        'Your OS and browser ship with ~150 trusted **root CAs**. Roots sign **intermediate** CAs, and intermediates sign site certificates:\n\n- `ISRG Root X1` (root, in your trust store)\n- → `R11` (intermediate, sent by the server)\n- → `shop.example.com` (leaf, valid 90 days)\n\nThe server must send the leaf **and** intermediates. A missing intermediate is the classic “works in Chrome, fails in curl / Java” bug.',
      callout: { kind: 'tip', text: 'Free services like Let’s Encrypt hand out certificates and renew them for you automatically. Certificates expire quickly now, so let a tool renew them.' },
      scene: { upTo: 4, hi: [3] },
      metrics: { Identity: 'verified ✓' },
    },
    {
      label: 'Finished',
      tag: 'technique',
      title: 'Done in one round trip',
      body:
        'Each side sends a **Finished** message. It is a seal over everything said so far. If anyone changed even one word, the seals won’t match.\n\nThe browser sends its Finished **together with** its first request for the page. So TLS 1.3 needs only **one round trip** (one message there and one back) after the connection opens. The older TLS 1.2 needed two.',
      analogy: 'It’s like both friends signing the bottom of the notes so far, then slipping the real question in with the signature to save time.',
      deeper:
        'Each side sends **Finished**, a MAC over every handshake message, so any tampering (say, a downgraded cipher list) is detected.\n\nThe client sends its Finished **and the HTTP request together**. TLS 1.3 needs just **1 RTT** after TCP, while TLS 1.2 needed 2. The server’s whole flight (ServerHello, certificate, Finished) arrives in one go, and the response is fully encrypted.',
      scene: { upTo: 7, hi: [4, 5, 6] },
      metrics: { RTT: '2 total (TCP + TLS)', 'Encrypted?': 'yes ✓' },
    },
    {
      label: 's_client',
      tag: 'example',
      title: 'Watch it yourself',
      body:
        'You can watch a real handshake with one command, `openssl s_client`. It prints what happened:\n\n- the chain of certificates, from website up to root\n- which TLS version and secret code were chosen\n- whether the certificate checked out (`0 (ok)` means yes)\n\nIt’s a great way to see the steps from this lesson happen for real.',
      analogy: 'It’s like holding the secret note up to the light to see every signature and stamp on it.',
      deeper:
        '`openssl s_client -connect shop.example.com:443 -servername shop.example.com -alpn h2` prints the whole handshake:\n\n- `Certificate chain`: each `s:` subject and `i:` issuer\n- `Protocol: TLSv1.3`, `Cipher: TLS_AES_256_GCM_SHA384`\n- `ALPN protocol: h2`\n- `Verify return code: 0 (ok)`, or the reason it failed\n\nAdd `-showcerts` to dump the PEM certificates, and pipe into `openssl x509 -noout -dates -subject` to check expiry.',
      scene: { upTo: 7, hi: [1, 3] },
    },
    {
      label: '0-RTT',
      tag: 'tradeoff',
      title: 'Coming back is even faster',
      body:
        'After your first visit, the server can give you a **session ticket**, like a pass for next time. When you return, you show the ticket and send your request straight away. This is called **0-RTT** (zero round trips of waiting).\n\nBut there’s a catch. A sneaky listener could copy that first message and **replay** it. So servers only allow it for safe requests, like viewing a page, never “send money”.',
      analogy: 'It’s like a fast pass at a theme park. Great for getting in quickly, but you wouldn’t want someone photocopying it to buy things in your name.',
      deeper:
        'After a handshake the server can issue a **session ticket** (a PSK). Next time the client presents it and can even send its first request as **early data**, before any reply: **0-RTT**.\n\nThe catch is that early data can be **replayed** by an attacker who captured it. Servers and CDNs typically accept 0-RTT only for idempotent requests like GET, and never for “transfer money”.',
      scene: { upTo: 9, hi: [8] },
      metrics: { RTT: '0 on resume' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- TLS keeps messages **secret**, **unchanged** and from the **real** website.\n- Slow codes agree on a key; fast codes lock the messages.\n- Hello, hello back, ID card, Finished: done in **one round trip**.\n- Certificates form a chain: **website → intermediate → root**.\n- Returning visitors can skip the wait with **0-RTT**, but only for safe requests.',
      deeper:
        '- TLS gives **confidentiality, integrity and authentication**.\n- Asymmetric crypto (**ECDHE** + signatures) sets up keys; symmetric (**AES-GCM**) encrypts data.\n- **ClientHello** (SNI, ALPN, key share) → **ServerHello + Certificate + Finished** → client Finished + data: **1 RTT**.\n- Certificates chain **leaf → intermediate → root CA**.\n- Resumption allows **0-RTT**, but only for replay-safe requests.\n\nTry it: `openssl s_client -connect example.com:443 -servername example.com`.',
      scene: { upTo: 9 },
    },
  ],
  devNotes: [
    'Never disable certificate verification (`verify=False`, `-k`, `NODE_TLS_REJECT_UNAUTHORIZED=0`) outside a throwaway test. Fix the trust store or the chain instead.',
    'Serve the **full chain** (leaf + intermediates); test with `openssl s_client` or SSL Labs, not just a browser that may have cached intermediates.',
    'Disable TLS 1.0/1.1, prefer TLS 1.3, and let your platform’s defaults pick ciphers; hand-tuned cipher lists age badly.',
    'Monitor certificate expiry (`openssl x509 -enddate`) and automate renewal with ACME; expired certs are a top cause of outages.',
    'For internal service-to-service traffic, consider **mTLS** (both sides present certificates), often provided by a service mesh.',
  ],
  interview: [
    {
      q: 'Walk me through a TLS 1.3 handshake.',
      a: 'The client sends **ClientHello** with supported ciphers, SNI, ALPN and an ECDHE key share. The server replies with **ServerHello** and its key share; both derive the shared secret, so the rest is encrypted. The server sends its **certificate**, **CertificateVerify** (a signature proving key ownership) and **Finished**. The client validates the chain, sends Finished and the first request: 1 RTT total.',
    },
    {
      q: 'Why does TLS use both asymmetric and symmetric cryptography?',
      a: 'Asymmetric crypto solves key agreement and identity between strangers (ECDHE for key exchange, RSA/ECDSA signatures for authentication), but it is computationally expensive. Symmetric ciphers like AES-GCM or ChaCha20-Poly1305 are orders of magnitude faster for bulk data. So TLS uses asymmetric only during the handshake, then encrypts everything symmetrically.',
    },
    {
      q: 'A client gets “unable to get local issuer certificate” but the site works in Chrome. What’s wrong?',
      a: 'Almost always the server isn’t sending its **intermediate certificate**. Browsers often fetch or cache missing intermediates; curl, Java and most libraries don’t. Confirm with `openssl s_client -showcerts` (only one cert in the chain) and fix by configuring the full-chain file on the server or load balancer. Less often, the client’s CA bundle is outdated.',
    },
    {
      q: 'What is forward secrecy?',
      a: 'Each session’s keys come from ephemeral Diffie-Hellman values that are discarded afterwards. Even if an attacker records traffic today and steals the server’s long-term private key next year, they can’t derive past session keys. TLS 1.3 makes forward secrecy mandatory by removing static RSA key exchange.',
    },
  ],
  pitfalls: [
    'Thinking HTTPS hides which site you visit. DNS (without DoH) and SNI (without ECH) still reveal the hostname.',
    'Believing the padlock means the site is trustworthy. It only proves you are talking to whoever controls that domain, and phishing sites have valid certificates too.',
    'Disabling verification “temporarily” to fix a chain error; that silently enables MITM attacks.',
  ],
};

/* ───────────────────────── Lesson: Firewalls & VPNs (topology) ───────────────────────── */
const firewallsVpn: Lesson = {
  id: 'firewalls-vpn',
  title: 'Firewalls, DMZs & VPNs',
  minutes: 13,
  level: 'Intermediate',
  summary: 'Decide which messages may pass between different areas, say “no” to everything else, and build locked tunnels for people who need to get in from outside.',
  bigIdea: 'A firewall is like a school security guard with a guest list: only visitors on the list get in, the public waits in reception, and staff working from home use a secret tunnel.',
  learn: [
    'How a firewall checks each message against a list of rules',
    'Why “block everything unless it’s allowed” is the safe starting point',
    'What a DMZ (a public waiting area) and a WAF add',
    'How a VPN builds a secret tunnel into the network',
    'What “zero trust” means and why it matters',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'inet', kind: 'cloud', x: 90, y: 230, label: 'Internet', info: 'Untrusted. Anything can come from here.' },
      { id: 'remote', kind: 'laptop', x: 90, y: 370, label: 'Remote dev', sub: 'home Wi-Fi', info: 'An employee working from home who needs the intranet app.' },
      { id: 'fw', kind: 'firewall', x: 270, y: 230, label: 'Edge firewall', info: 'Stateful firewall between the Internet, the DMZ and the internal network.' },
      { id: 'waf', kind: 'firewall', x: 460, y: 100, label: 'WAF', sub: 'L7 filter', info: 'Web Application Firewall: inspects HTTP requests for attacks like SQL injection.' },
      { id: 'web', kind: 'server', x: 610, y: 100, label: 'Web server', sub: '10.0.1.10', info: 'Public website in the DMZ. Reachable from the Internet on 443 only.' },
      { id: 'vpn', kind: 'router', x: 460, y: 320, label: 'VPN gateway', sub: 'UDP 51820', info: 'WireGuard endpoint. Authenticated remote users land here.' },
      { id: 'app', kind: 'server', x: 610, y: 320, label: 'Intranet app', sub: '10.0.2.15', info: 'Internal app. Never reachable directly from the Internet.' },
      { id: 'db', kind: 'db', x: 730, y: 220, label: 'Database', sub: '10.0.2.20', info: 'Only the app servers may connect, on 5432.' },
    ],
    links: [
      { from: 'inet', to: 'fw' },
      { from: 'remote', to: 'inet' },
      { from: 'fw', to: 'waf' },
      { from: 'waf', to: 'web' },
      { from: 'fw', to: 'vpn' },
      { from: 'vpn', to: 'app' },
      { from: 'web', to: 'app', label: ':8080' },
      { from: 'app', to: 'db', label: ':5432' },
      { from: 'remote', to: 'vpn', dashed: true, label: 'tunnel' },
    ],
  },
  steps: [
    {
      label: 'Flat net',
      tag: 'problem',
      title: 'If every door is open',
      body:
        'Imagine anyone on the Internet could reach every computer in a company. That includes the **database** (where all the important data lives) and the admin controls. Billions of people, and lots of robot programs, could knock on every door.\n\nOne weak password, and a bad guy is in. From there, they can reach everything else. We need **checkpoints** that decide which messages may pass.',
      analogy: 'Imagine a school with no front desk and every door unlocked. Anyone off the street could walk straight into the head teacher’s office.',
      deeper:
        'Imagine every server had a public IP and no filtering. The database, the admin panel and SSH would all be one packet away from 5 billion Internet users and countless scanning bots.\n\nOne weak password or unpatched service, and the attacker is in, with a clear path to everything else. We need **choke points** that decide which traffic may pass between areas of different trust.',
      scene: {
        hot: ['inet-fw', 'fw-vpn', 'vpn-app', 'app-db'],
        packets: [{ path: ['inet', 'fw', 'vpn', 'app', 'db'], label: 'tcp :5432 ?!', tone: 'bad' }],
        notes: [{ at: 'db', text: 'Exposed to\nthe whole Internet', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Filtering',
      tag: 'concept',
      title: 'Checking a list of rules',
      body:
        'A **firewall** (a guard for network traffic) checks every message against a list of rules. Each rule looks at where the message comes from, where it’s going, and which **port** (door number) it wants. Then it says **allow** or **deny**.\n\nThe guard reads the rules from the top. The **first rule that matches wins**. Here, web visits on port 443 get in. A knock on the database door is turned away.',
      analogy: 'It’s like a security guard at the school gate with a clipboard. They read down the list and stop at the first line that fits the visitor.',
      deeper:
        'A firewall compares each packet against an ordered **rule list** (an ACL). A rule matches on source/destination IP, protocol and ports, then **allows** or **denies**.\n\nRules are evaluated **top to bottom; the first match wins**. Here, HTTPS to the web tier is allowed, while a probe for the database port from the Internet matches nothing permissive and is dropped.',
      scene: {
        active: ['fw'],
        packets: [
          { path: ['inet', 'fw', 'waf', 'web'], label: 'tcp :443 ✓', tone: 'ok' },
          { path: ['inet', 'fw'], label: 'tcp :5432', tone: 'bad', lost: true, delay: 1.5 },
        ],
        tables: [
          {
            title: 'Edge firewall rules',
            cols: ['#', 'Src', 'Dst', 'Port', 'Action'],
            rows: [
              ['1', 'any', '10.0.1.10', 'tcp 443', 'allow'],
              ['2', 'any', 'vpn-gw', 'udp 51820', 'allow'],
              ['3', 'any', 'any', 'any', 'deny'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Default deny',
      tag: 'technique',
      title: 'Say no unless it’s on the list',
      body:
        'The last rule, **deny everything**, is the most important one. You can’t list every bad visitor. There are far too many! Instead, you list the few allowed ones and block the rest. This is called **default deny**.\n\nA forgotten test program on some odd port? Blocked. Someone trying to log in to a server straight from the Internet? Blocked. Staff use the VPN instead.',
      analogy: 'Think of a birthday party with a guest list. The guard doesn’t need a list of everyone who isn’t invited. If your name isn’t on the list, you don’t get in.',
      deeper:
        'The last rule, **deny any any**, is the most important. Instead of listing everything bad (impossible), you list the few things that are allowed and block the rest. That is **default deny**, also called an allowlist.\n\nA forgotten test service on port 8000? Blocked automatically. SSH from the Internet? Blocked; admins come in through the VPN instead.',
      callout: { kind: 'key', text: 'Every open door is a door someone can attack. If you can’t say why a rule exists, remove it.' },
      scene: {
        active: ['fw'],
        packets: [
          { path: ['inet', 'fw'], label: 'tcp :22', tone: 'bad', lost: true },
          { path: ['inet', 'fw'], label: 'tcp :8000', tone: 'bad', lost: true, delay: 0.8 },
        ],
        tables: [
          {
            title: 'Edge firewall rules',
            cols: ['#', 'Src', 'Dst', 'Port', 'Action'],
            rows: [
              ['1', 'any', '10.0.1.10', 'tcp 443', 'allow'],
              ['2', 'any', 'vpn-gw', 'udp 51820', 'allow'],
              ['3', 'any', 'any', 'any', 'deny'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Stateful',
      tag: 'concept',
      title: 'A guard who remembers',
      body:
        'The web server asks the Internet for an update. The answer comes back **in** from outside, and no rule lets that in. Uh-oh!\n\nA **stateful** firewall solves this. It keeps a list of conversations that started from inside. Replies that match a conversation are let in. Messages nobody asked for are still blocked. Cloud firewalls work this way too.',
      analogy: 'It’s like a guard who remembers that a teacher ordered pizza. When the driver arrives, the guard lets them in. A stranger with a pizza nobody ordered is turned away.',
      deeper:
        'The web server fetches a security update from the Internet. The reply comes back *inbound* from a random server to a random ephemeral port, and no rule allows that.\n\nA **stateful** firewall tracks each connection in a **state table**. Replies that match an existing outbound connection are allowed automatically; unsolicited inbound packets are not. Old **stateless** filters needed fragile “allow high ports” rules for this. Cloud security groups are stateful too.',
      scene: {
        active: ['fw'],
        packets: [
          { path: ['web', 'waf', 'fw', 'inet'], label: 'GET updates', tone: 'req' },
          { path: ['inet', 'fw', 'waf', 'web'], label: 'reply ✓ (state)', tone: 'res', delay: 3.4 },
        ],
        tables: [
          {
            title: 'Connection state table',
            cols: ['Src', 'Dst', 'State'],
            rows: [
              ['10.0.1.10:50412', '151.101.2.132:443', 'ESTABLISHED'],
              ['203.0.113.9:61022', '10.0.1.10:443', 'ESTABLISHED'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'DMZ',
      tag: 'technique',
      title: 'A public area and a private area',
      body:
        'Things the public must reach, like the website, live in a **DMZ**. That’s a separate area with its own rules. Private systems live in an inside area the Internet can never reach directly.\n\nEven between areas there are rules. The web server may talk to the app. Only the app may talk to the database. So if the web server gets broken into, the attacker is still stuck.',
      analogy: 'Think of the school reception area. Visitors can sit there and talk to the front desk, but they need a staff pass to go any further into the classrooms.',
      deeper:
        'Servers the public must reach go in a **DMZ**, a separate zone with its own rules. Internal systems live in a zone the Internet can never reach directly.\n\nTraffic between zones is filtered too: the web server may call the app on `:8080`, and only the app may reach the database on `:5432`. If the web server is compromised, the attacker is still boxed in.',
      scene: {
        zones: [
          { label: 'DMZ', x: 405, y: 45, w: 260, h: 125, tone: 'data' },
          { label: 'Internal', x: 405, y: 175, w: 380, h: 220, tone: 'ok' },
        ],
        hot: ['web-app', 'app-db'],
        packets: [
          { path: ['inet', 'fw', 'waf', 'web'], label: 'HTTPS', tone: 'req' },
          { path: ['web', 'app', 'db'], label: 'query', tone: 'data', delay: 3.4 },
        ],
      },
    },
    {
      label: 'WAF',
      tag: 'concept',
      title: 'A guard who reads the message',
      body:
        'A normal firewall only checks the door number. It sees “web visit on port 443” and lets it in, even if the message hides a nasty trick. A **WAF** (Web Application Firewall) actually reads the web request. It looks for known attack tricks, like **SQL injection** (sneaking database commands into a form).\n\nIt’s a safety net. The app itself still needs to be built safely.',
      analogy: 'It’s like a guard who doesn’t just check that a parcel has the right address, but also looks inside for anything dangerous.',
      deeper:
        'A port filter sees “TCP to 443” and lets it through, even if the request body carries a SQL injection attempt. A **WAF** works at **L7**: it decrypts (or sits after TLS termination) and inspects paths, headers and bodies against rules such as the OWASP Core Rule Set, plus rate limits and bot detection.\n\nIt is a safety net, not a substitute for fixing the app: parameterised queries still matter.',
      scene: {
        zones: [
          { label: 'DMZ', x: 405, y: 45, w: 260, h: 125, tone: 'data' },
          { label: 'Internal', x: 405, y: 175, w: 380, h: 220, tone: 'ok' },
        ],
        active: ['waf'],
        packets: [{ path: ['inet', 'fw', 'waf'], label: "id=1' OR '1'='1", tone: 'bad', lost: true }],
        notes: [{ at: 'waf', text: 'Blocked: SQLi rule\n942100', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'VPN',
      tag: 'technique',
      title: 'A secret tunnel in',
      body:
        'A developer working from home needs an inside app. A **VPN** (Virtual Private Network) wraps her messages in a locked outer package, addressed to the company’s VPN gateway. The Internet only sees scrambled nonsense. The gateway unwraps them, and she seems to be inside the building.\n\nTwo popular kinds are **IPsec**, the long-time standard, and **WireGuard**, a newer one that is small and fast.',
      analogy: 'Imagine a secret tunnel from a teacher’s house straight into the staff room. People on the street only see a closed tunnel, not who is inside or what they carry.',
      deeper:
        'The remote developer needs the intranet app. A **VPN** wraps her packets in an encrypted outer packet addressed to the VPN gateway, so the Internet only sees `UDP 51820` gibberish. The gateway unwraps them and she appears to be inside the network.\n\n- **IPsec**: the long-standing standard for site-to-site links between offices and clouds.\n- **WireGuard**: modern, ~4,000 lines of code, fast, key-based. Tailscale and many cloud VPNs build on it.',
      scene: {
        zones: [{ label: 'Internal', x: 405, y: 175, w: 380, h: 220, tone: 'ok' }],
        active: ['remote', 'vpn'],
        hot: ['remote-vpn'],
        packets: [
          { path: ['remote', 'vpn'], label: '🔒 tunnel', tone: 'ctrl' },
          { path: ['vpn', 'app'], label: 'GET /intranet', tone: 'req', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Split tunnel',
      tag: 'tradeoff',
      title: 'All of it in the tunnel, or just some?',
      body:
        'With a **full tunnel**, *all* her internet use goes through the company. It all gets checked, but videos take a long detour and slow down.\n\nWith a **split tunnel**, only company traffic uses the tunnel. Everything else goes straight out. That’s faster. But the outside traffic isn’t protected by the company, and a hacked laptop could connect both worlds.',
      analogy: 'It’s like choosing whether the teacher uses the secret tunnel for every trip, even to the shops, or only when going to school.',
      deeper:
        '**Full tunnel**: *all* her traffic goes through the company, so it is inspected and filtered, but YouTube now detours via headquarters and the gateway carries everything.\n\n**Split tunnel**: only company prefixes (`10.0.0.0/8`) use the tunnel; everything else goes straight out. That is faster and cheaper, but traffic outside the tunnel isn’t protected by corporate controls, and a compromised laptop bridges both worlds.',
      callout: { kind: 'tip', text: 'Commands like `ip route` or `route print` show which addresses go into the tunnel.' },
      scene: {
        active: ['remote'],
        packets: [
          { path: ['remote', 'vpn'], label: '10.0.2.15 → tunnel', tone: 'ctrl' },
          { path: ['remote', 'inet'], label: 'youtube → direct', tone: 'data', delay: 0.6 },
        ],
        notes: [{ at: 'remote', text: 'split: only 10.0.0.0/8\nin the tunnel', pos: 'right' }],
      },
    },
    {
      label: 'Zero trust',
      tag: 'concept',
      title: 'Zero trust: check everyone, every time',
      body:
        'Old-style security says “inside means trusted”. But if one laptop tricked by a fake email joins the VPN, it’s now inside! **Zero trust** says: never trust something just because of where it is.\n\nEvery request gets checked. Who are you? Is your device healthy? Are you allowed to do this? Services check each other too. Firewalls still help, but they aren’t the only guard anymore.',
      analogy: 'It’s like a school where you show your ID card at every classroom door, not just at the front gate. Getting past the gate doesn’t mean you can go anywhere.',
      deeper:
        'Perimeter security assumes “inside = trusted”. But one phished laptop on the VPN is then *inside*. **Zero trust** says: never trust based on network location alone.\n\nEvery request is checked for **user identity** (SSO + MFA), **device health** and **least-privilege policy**, usually through an identity-aware proxy, and services authenticate each other with mTLS. Firewalls and segmentation remain, but they are no longer the only line.',
      scene: {
        zones: [{ label: 'Internal', x: 405, y: 175, w: 380, h: 220, tone: 'ok' }],
        active: ['app', 'db'],
        hot: ['app-db', 'web-app'],
        notes: [
          { at: 'app', text: 'who? which device?\nallowed?', tone: 'ctrl', pos: 'bottom' },
        ],
        packets: [{ path: ['remote', 'vpn', 'app'], label: 'token + device cert', tone: 'ok' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A firewall checks each message against rules, top to bottom; the **first match wins**.\n- **Block everything** unless it’s on the list, and remember conversations.\n- Put public things in a **DMZ**; add a **WAF** to read web requests.\n- A **VPN** is a secret tunnel in; pick full or split tunnel on purpose.\n- **Zero trust** checks who you are on every request.',
      deeper:
        '- Firewalls match rules on the **5-tuple**, top to bottom, first match wins.\n- **Default deny** plus **stateful** tracking is the baseline.\n- Put public services in a **DMZ**; filter between zones; add a **WAF** for L7 attacks.\n- **VPNs** (IPsec, WireGuard) tunnel remote users or sites in; choose full vs **split tunnel** deliberately.\n- **Zero trust** checks identity and device on every request.',
      scene: {
        zones: [
          { label: 'DMZ', x: 405, y: 45, w: 260, h: 125, tone: 'data' },
          { label: 'Internal', x: 405, y: 175, w: 380, h: 220, tone: 'ok' },
        ],
        active: ['fw', 'waf', 'vpn'],
      },
    },
  ],
  devNotes: [
    'Cloud security groups are stateful allowlists: open only the ports you need, and reference other security groups (“app-sg may reach db-sg on 5432”) instead of CIDRs.',
    'On Linux hosts, `sudo nft list ruleset` or `sudo iptables -L -n -v` shows the active rules; `ufw` is a friendly front end.',
    'A timeout (not “refused”) when connecting usually means a firewall or security group is silently dropping; check both directions and any network ACLs.',
    'Don’t put databases or admin panels behind “security by obscurity” ports; keep them private and reach them via VPN, bastion or `ssh -L`.',
  ],
  interview: [
    {
      q: 'What is the difference between a stateless and a stateful firewall?',
      a: 'A **stateless** filter judges each packet in isolation against rules, so you must explicitly allow return traffic (often broad high-port ranges). A **stateful** firewall tracks connections in a state table and automatically allows packets belonging to an established, permitted connection while dropping unsolicited ones. Most modern firewalls and cloud security groups are stateful; AWS network ACLs are stateless.',
    },
    {
      q: 'What is a DMZ and why use one?',
      a: 'A DMZ is a network zone for services that must be reachable from the Internet, such as web servers and mail gateways, separated by firewalls from both the Internet and the internal network. If a public server is compromised, inter-zone rules stop the attacker from freely reaching internal systems like databases. It is an application of defence in depth and segmentation.',
    },
    {
      q: 'Compare full-tunnel and split-tunnel VPNs.',
      a: 'Full tunnel sends all client traffic through the VPN, so the company can inspect and filter it, at the cost of latency and gateway bandwidth. Split tunnel sends only corporate prefixes through the tunnel and the rest directly, which is faster and cheaper, but Internet traffic bypasses corporate controls. Many organisations now pair split tunnelling with zero-trust access and endpoint protection.',
    },
  ],
  pitfalls: [
    'Placing a broad allow rule above a specific deny; first match wins, so the deny never fires.',
    'Treating the VPN as the security model: once connected, a compromised device often reaches far too much.',
    'Thinking a WAF fixes vulnerable code; it reduces risk but can be bypassed.',
  ],
};

/* ───────────────────────── Lesson: Common attacks (topology, defensive) ───────────────────────── */
const commonAttacks: Lesson = {
  id: 'common-attacks',
  title: 'Common Network Attacks & Defences',
  minutes: 14,
  level: 'Intermediate',
  summary: 'A tour of the classic network tricks from the defender’s side: what each one looks like, how to spot it, and how to stop it.',
  bigIdea: 'Network attacks are like tricks played on a town’s post: someone reading letters on the way, pretending to be the postman, faking the phone book, rattling door handles, or flooding a shop with fake customers.',
  learn: [
    'How someone can sneak into the middle of a conversation, and how TLS and HSTS stop them',
    'How fake address answers (ARP and DNS spoofing) are spotted and blocked',
    'Why attackers rattle door handles with port scans, and how to have fewer doors',
    'How SYN floods work and the clever SYN cookie fix',
    'Two kinds of DDoS floods, and how big networks soak them up',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'laptop', x: 90, y: 240, label: 'User', sub: '192.168.1.20', info: 'An ordinary user on a shared Wi-Fi network.' },
      { id: 'gw', kind: 'router', x: 260, y: 240, label: 'Wi-Fi router', sub: '192.168.1.1', info: 'The LAN’s default gateway.' },
      { id: 'evil', kind: 'attacker', x: 175, y: 360, label: 'Attacker', sub: 'same Wi-Fi', info: 'Someone on the same local network who tries to get in the middle.' },
      { id: 'dns', kind: 'dns', x: 300, y: 90, label: 'DNS resolver', info: 'Resolves names for the LAN. A target for spoofed answers.' },
      { id: 'inet', kind: 'cloud', x: 430, y: 240, label: 'Internet' },
      { id: 'bot', kind: 'attacker', x: 430, y: 370, label: 'Botnet', sub: '50,000 devices', info: 'Compromised cameras, routers and servers that an attacker rents out for floods.' },
      { id: 'cdn', kind: 'cdn', x: 590, y: 240, label: 'CDN / scrubbing', info: 'Huge anycast edge network that absorbs floods and filters bad traffic before the origin.' },
      { id: 'srv', kind: 'server', x: 720, y: 240, label: 'Origin server', sub: 'shop.example.com', info: 'The real application. Ideally only reachable via the CDN.' },
    ],
    links: [
      { from: 'user', to: 'gw' },
      { from: 'evil', to: 'gw', dashed: true },
      { from: 'user', to: 'evil', dashed: true },
      { from: 'gw', to: 'dns' },
      { from: 'gw', to: 'inet' },
      { from: 'bot', to: 'inet', dashed: true },
      { from: 'inet', to: 'cdn' },
      { from: 'cdn', to: 'srv' },
    ],
  },
  steps: [
    {
      label: 'Threats',
      tag: 'problem',
      title: 'Know the tricks to stop them',
      body:
        'The Internet was built for friendly computers. Many of its systems, like **ARP**, **DNS** and **IP**, simply believe what they’re told. Attackers take advantage of that trust. They try to **listen in**, **send you the wrong way**, **look for weak spots** or **flood** a service.\n\nIn this lesson you are the defender. For each trick, you’ll learn how to **spot** it and how to **stop** it.',
      analogy: 'Imagine a friendly town where everyone believes every letter and every sign. That works fine, until a trickster moves in.',
      deeper:
        'Networks were designed for cooperating machines: ARP, DNS and IP all trust what they are told. Attackers abuse that trust to **intercept** traffic, **redirect** victims, **map** targets or **overwhelm** services.\n\nThis lesson is a defender’s view: for each attack, what it looks like, how you **detect** it and the standard **mitigation**. No attack tooling, only how to stop it.',
      scene: {
        active: ['evil', 'bot'],
        zones: [{ label: 'Shared LAN', x: 35, y: 190, w: 290, h: 240, tone: 'req' }],
        notes: [{ at: 'bot', text: 'intercept · redirect\n· scan · flood', tone: 'bad', pos: 'right' }],
      },
    },
    {
      label: 'MITM',
      tag: 'concept',
      title: 'Someone in the middle',
      body:
        'In a **man-in-the-middle** attack (MITM), someone sneaks between you and the website. They pass messages along, so neither side notices. Without a lock, they can read your passwords or change the page.\n\nThey might set up a fake Wi-Fi called “Airport_Free”. Or they might trick your computer on a shared network. The fix is always the same: make the website **prove who it is** with secret-code maths.',
      analogy: 'It’s like a sneaky mail sorter who opens your letters, reads them, maybe changes a word, then seals them up again and sends them on.',
      deeper:
        'In a **MITM** attack the attacker positions themselves between the user and the server, relaying traffic so neither side notices. Without encryption they can read cookies and passwords, or rewrite pages.\n\nTypical ways in: a rogue Wi-Fi hotspot named “Airport_Free”, a spoofed gateway on a shared LAN (next step) or a poisoned DNS answer. The defence is the same in every case: **cryptographic authentication** of the server.',
      scene: {
        zones: [{ label: 'Shared LAN', x: 35, y: 190, w: 290, h: 240, tone: 'req' }],
        active: ['evil'],
        hot: ['user-evil', 'evil-gw'],
        packets: [{ path: ['user', 'evil', 'gw', 'inet'], label: 'traffic via attacker', tone: 'bad' }],
      },
    },
    {
      label: 'ARP spoof',
      tag: 'example',
      title: 'Pretending to be the router',
      body:
        '**ARP** is how computers on a local network ask “who has this address?” It has no way to check the answers. So an attacker can shout “I am the router!” Your laptop believes it and sends its traffic to the attacker.\n\n**Spot it**: `arp -a` shows the router’s **MAC** (its hardware name tag) suddenly changing.\n**Stop it**: smart network switches can check ARP answers and block fake ones.',
      analogy: 'It’s like someone putting on a postman’s hat and telling everyone on the street, “Give your letters to me, I’m the postman now.”',
      deeper:
        'ARP has no authentication. An attacker on the LAN can send unsolicited ARP replies claiming “192.168.1.1 is at **my** MAC”. The victim updates its cache and starts sending gateway traffic to the attacker.\n\n**Detect**: `arp -a` shows the gateway’s MAC changing, or two IPs sharing one MAC; IDS tools alert on ARP floods.\n**Prevent**: switch features such as **Dynamic ARP Inspection** and DHCP snooping, port security, 802.1X, and client isolation on Wi-Fi.',
      scene: {
        zones: [{ label: 'Shared LAN', x: 35, y: 190, w: 290, h: 240, tone: 'req' }],
        active: ['user', 'evil'],
        packets: [{ path: ['evil', 'user'], label: 'ARP: .1 is at ee:ee…', tone: 'bad' }],
        tables: [
          {
            title: 'User’s ARP cache',
            cols: ['IP', 'MAC', 'Note'],
            rows: [
              ['192.168.1.1', 'ee:ee:ee:12:34:56', 'changed!'],
              ['192.168.1.66', 'ee:ee:ee:12:34:56', 'same MAC'],
            ],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'TLS + HSTS',
      tag: 'technique',
      title: 'Why the padlock beats the sneak',
      body:
        'Even in the middle, the attacker can’t make a real **certificate** (the website’s ID card) for `shop.example.com`. They don’t have its private key. So your browser shows a big warning instead.\n\nOne trick is left: catching your very first visit before it switches to the safe `https://`. **HSTS** fixes that. It tells the browser: “Always use the safe way for this site, every time.”',
      analogy: 'It’s like a letter in a locked box that only the real shop can open. The sneaky sorter can carry it, but can’t open it or fake the shop’s seal.',
      deeper:
        'Even sitting in the path, the attacker can’t produce a valid certificate for `shop.example.com`, because they don’t have the private key. The browser shows a full-page error instead of connecting.\n\nThe remaining trick is **SSL stripping**: intercept the first plain `http://` request and never upgrade it. **HSTS** (`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`) tells the browser to *only ever* use HTTPS for the site, and the preload list covers even the very first visit.',
      callout: { kind: 'key', text: 'TLS proves the website is real, and HSTS makes sure you always use it. Together they beat the sneak in the middle, as long as you never click past a certificate warning.' },
      scene: {
        zones: [{ label: 'Shared LAN', x: 35, y: 190, w: 290, h: 240, tone: 'req' }],
        active: ['user', 'srv'],
        packets: [{ path: ['user', 'evil', 'gw', 'inet', 'cdn', 'srv'], label: '🔒 TLS (unreadable)', tone: 'ok' }],
        notes: [{ at: 'evil', text: 'sees only\nciphertext', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'DNS spoof',
      tag: 'example',
      title: 'A fake address book',
      body:
        '**DNS** turns names like `shop.example.com` into number addresses. If an attacker slips in a **fake answer**, everyone who asked gets sent to the wrong place for a while.\n\n**Spot it**: different DNS servers give different answers, or you see certificate errors.\n**Stop it**: **DNSSEC** adds signatures, so fake answers fail the check. And TLS helps again: a fake server has no valid ID card.',
      analogy: 'It’s like someone swapping a page in the town’s phone book, so calls to the pizza shop go to a trickster instead.',
      deeper:
        'If an attacker can get a **forged DNS answer** accepted (“shop.example.com is at 6.6.6.6”), every user of that resolver is sent to the wrong server until the TTL expires.\n\n**Detect**: answers that differ between resolvers, unexpected IPs or certificate errors.\n**Prevent**: resolvers randomise query IDs and source ports; **DNSSEC** signs records so forgeries fail validation; **DoH/DoT** protect the client-to-resolver hop. And again, TLS means a fake IP still can’t present a valid certificate.',
      scene: {
        active: ['dns'],
        packets: [
          { path: ['evil', 'gw', 'dns'], label: 'forged A record', tone: 'bad', lost: true },
          { path: ['dns', 'gw', 'user'], label: 'DNSSEC-valid answer', tone: 'ok', delay: 2.6 },
        ],
        notes: [{ at: 'dns', text: 'signature invalid\n→ rejected', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'Port scan',
      tag: 'concept',
      title: 'Rattling door handles',
      body:
        'Before attacking, bad guys **scan** to see what’s open. They knock on lots of **ports** (door numbers) to see which ones answer. Robot programs scan the whole Internet in minutes, so any new server gets checked within hours.\n\n**Spot it**: one visitor knocking on many doors very fast.\n**Stop it**: have fewer doors. Block everything you don’t need. Nobody can attack a door that isn’t there.',
      analogy: 'It’s like a burglar walking down a street, quietly trying every front door handle to see which one is unlocked.',
      deeper:
        'Before attacking, adversaries **map** what is exposed: which IPs answer and which ports reply with SYN-ACK (open), RST (closed) or nothing (filtered). Internet-wide scans of all IPv4 addresses take minutes, so any new public service is probed within hours.\n\n**Detect**: one source touching many ports or hosts in a short window; firewall logs and IDS rules flag it.\n**Mitigate**: **least exposure**: default-deny firewalls, origin reachable only from the CDN, admin access via VPN. You can’t be attacked on a port that isn’t there.',
      scene: {
        active: ['cdn'],
        packets: [
          { path: ['bot', 'inet', 'cdn'], label: 'probe :22', tone: 'bad', lost: true },
          { path: ['bot', 'inet', 'cdn'], label: 'probe :3306', tone: 'bad', lost: true, delay: 0.5 },
          { path: ['bot', 'inet', 'cdn'], label: 'probe :443', tone: 'req', delay: 1 },
        ],
        notes: [{ at: 'srv', text: 'origin allows only\nCDN IP ranges', tone: 'ok', pos: 'bottom' }],
      },
    },
    {
      label: 'SYN flood',
      tag: 'technique',
      title: 'Too many fake hellos',
      body:
        'A **TCP** connection starts with a “hello” called a **SYN**. In a **SYN flood**, an attacker sends tons of hellos but never finishes the conversation. The server saves a spot for each one, until it runs out of room. Then real visitors are turned away.\n\n**SYN cookies** fix this. The server saves nothing. It hides the details in its reply, and checks them when a real answer returns.',
      analogy: 'Imagine prank callers booking every table at a restaurant and never showing up. SYN cookies are like the restaurant only giving out tables to people who actually walk in.',
      deeper:
        'A **SYN flood** sends a torrent of SYNs (often from spoofed IPs) and never completes the handshake. Each half-open connection uses a slot in the server’s backlog until it is full and real users are refused.\n\n**SYN cookies** remove the memory cost: the server encodes the connection details into its SYN-ACK sequence number and allocates nothing until a valid ACK returns. Linux enables them automatically under pressure (`net.ipv4.tcp_syncookies = 1`). CDNs and load balancers absorb floods before they reach you.',
      scene: {
        active: ['cdn'],
        packets: [
          { path: ['bot', 'inet', 'cdn'], label: 'SYN', tone: 'bad' },
          { path: ['bot', 'inet', 'cdn'], label: 'SYN', tone: 'bad', delay: 0.3 },
          { path: ['bot', 'inet', 'cdn'], label: 'SYN', tone: 'bad', delay: 0.6 },
          { path: ['cdn', 'inet', 'bot'], label: 'SYN-ACK (cookie)', tone: 'ctrl', delay: 2.4 },
        ],
        notes: [{ at: 'cdn', text: 'no state kept\nuntil valid ACK', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'DDoS',
      tag: 'tradeoff',
      title: 'Floods: jammed roads and busy staff',
      body:
        'A **DDoS** is a flood from thousands of hacked devices at once. There are two main kinds:\n\n- **Volume floods**: so much junk data that your internet pipe fills up. The fix is a huge network, like a **CDN** (servers spread around the world), that soaks it up.\n- **Busy-page floods**: lots of real-looking requests to slow pages. The fix is **rate limits** (a cap on requests per visitor) and caching.',
      analogy: 'It’s like a shop hit by a giant fake crowd. Either the street jams so nobody reaches the door, or fake shoppers keep asking staff for the slowest, hardest things.',
      deeper:
        '- **Volumetric** (L3/L4): raw bandwidth, such as UDP or amplified DNS/NTP reflection, measured in Tbps. It fills your pipe before any server sees it. The defence is **capacity**: anycast CDNs and scrubbing centres spread and filter it.\n- **Application layer** (L7): floods of legitimate-looking HTTP requests to expensive pages (search, login). The defences are **rate limiting**, caching, WAF rules, bot challenges and autoscaling.\n\nMeanwhile real users still get through.',
      scene: {
        active: ['cdn', 'srv'],
        packets: [
          { path: ['bot', 'inet', 'cdn'], label: '2 Tbps UDP', tone: 'bad', lost: true },
          { path: ['bot', 'inet', 'cdn'], label: 'GET /search ×1M', tone: 'bad', lost: true, delay: 0.6 },
          { path: ['user', 'gw', 'inet', 'cdn', 'srv'], label: 'real user ✓', tone: 'ok', delay: 1 },
        ],
        tables: [
          {
            title: 'DDoS types',
            cols: ['Type', 'Defence'],
            rows: [
              ['Volumetric L3/L4', 'anycast CDN, scrubbing'],
              ['SYN flood', 'SYN cookies, LB'],
              ['L7 HTTP flood', 'rate limit, WAF, cache'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Detect',
      tag: 'technique',
      title: 'Know what normal looks like',
      body:
        'You can only spot something strange if you know what normal looks like. So keep an eye on:\n\n- how many requests come in, and how many fail\n- firewall logs\n- DNS lookups and certificate warnings\n- alarms for fake ARP answers and scans\n\nAlso have a plan ready. Who turns on extra protection? Who calls for help?',
      analogy: 'It’s like a shopkeeper who knows a normal Tuesday brings 50 customers. If 2,000 show up at once, they know something is wrong and follow their emergency plan.',
      deeper:
        'You can only spot an anomaly if you know the baseline. Collect and alert on:\n\n- request rate, error rate and latency per endpoint\n- firewall and flow logs (VPC flow logs, NetFlow)\n- DNS query logs and certificate warnings\n- IDS/IPS alerts for ARP anomalies and scans\n\nHave a runbook: who flips the CDN into “under attack” mode, how to tighten rate limits, who contacts the provider.',
      callout: { kind: 'tip', text: 'When a visitor asks too often, reply with `429 Too Many Requests` and a `Retry-After` time. Polite programs will wait instead of trying even harder.' },
      scene: {
        active: ['srv', 'cdn'],
        hot: ['cdn-srv'],
        notes: [
          { at: 'srv', text: 'alert: 40× normal\nreq/s on /search', tone: 'bad', pos: 'bottom' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Someone in the middle**: stopped by **TLS + HSTS**.\n- **Fake router (ARP)**: smart switches check answers, and TLS still protects you.\n- **Fake address book (DNS)**: **DNSSEC** and TLS.\n- **Door rattling (port scans)**: have fewer open doors.\n- **Fake hellos (SYN flood)**: **SYN cookies**.\n- **Big floods (DDoS)**: a CDN to soak it up, plus **rate limits**.',
      deeper:
        '- **MITM / ARP spoofing**: detect MAC changes; prevent with DAI, 802.1X and, above all, **TLS + HSTS**.\n- **DNS spoofing**: **DNSSEC**, randomised queries, DoH/DoT, TLS.\n- **Port scans**: inevitable; answer with **least exposure** and default deny.\n- **SYN floods**: **SYN cookies** and upstream absorption.\n- **DDoS**: **CDN/scrubbing** for volume, **rate limiting**/WAF for L7.',
      scene: { active: ['user', 'srv', 'cdn', 'dns'] },
    },
  ],
  devNotes: [
    'Serve everything over HTTPS, redirect HTTP → HTTPS, and send an HSTS header; submit the domain to the HSTS preload list once you are sure.',
    'Lock the origin down so it accepts traffic only from your CDN or load balancer (provider IP ranges or authenticated origin pulls).',
    'Add rate limiting per IP / API key / user at the edge and in the app (token bucket), returning `429` with `Retry-After`.',
    'Make expensive endpoints cheap to refuse: cache aggressively, paginate, and put timeouts and queue limits on everything.',
  ],
  interview: [
    {
      q: 'How does HTTPS protect against a man-in-the-middle, and where can it still fail?',
      a: 'TLS authenticates the server with a certificate chained to a trusted CA, and the attacker can’t produce one for the real domain without its private key, so interception causes a certificate error. It fails if users click through warnings, if a malicious root CA is installed on the device, or if the first request is plain HTTP and gets stripped, which HSTS and preload prevent.',
    },
    {
      q: 'What is a SYN flood and how do SYN cookies work?',
      a: 'A SYN flood sends many SYNs without completing handshakes, filling the server’s half-open connection backlog. With SYN cookies, the server keeps no state: it encodes a hash of the connection 4-tuple, a timestamp and the MSS into its initial sequence number. A legitimate client’s ACK returns that number + 1, letting the server validate and rebuild the connection.',
    },
    {
      q: 'Distinguish volumetric and application-layer DDoS and how you mitigate each.',
      a: '**Volumetric** attacks saturate bandwidth with raw packets, often UDP reflection or amplification; you need upstream capacity such as an anycast CDN or scrubbing service, because your own link is already full. **L7** attacks send valid-looking HTTP requests to costly endpoints; mitigate with rate limiting, caching, WAF and bot rules, and autoscaling. Both need monitoring baselines to detect quickly.',
    },
  ],
  pitfalls: [
    'Thinking a firewall alone stops DDoS: volumetric floods saturate the link before your firewall sees them.',
    'Believing obscure ports hide services. Scanners check all 65,535 ports routinely.',
    'Assuming the LAN is safe: ARP and DHCP spoofing need only one malicious or infected device on the same segment.',
    'Leaving the origin’s IP reachable directly, which lets attackers bypass the CDN entirely.',
  ],
};

const chapter: Chapter = {
  id: 'security',
  num: 7,
  title: 'Security',
  blurb: 'Encrypt and authenticate with TLS, control traffic with firewalls and VPNs, and recognise and defend against the classic network attacks.',
  lessons: [tlsHandshake, firewallsVpn, commonAttacks],
  quiz: [
    {
      q: 'Why does TLS use asymmetric cryptography only during the handshake?',
      options: [
        'Asymmetric keys expire after one minute',
        'Asymmetric crypto is slow, so it is used to agree keys and prove identity, then fast symmetric ciphers encrypt the data',
        'Symmetric crypto is more secure for authentication',
        'Browsers don’t support asymmetric encryption for page content',
      ],
      answer: 1,
      explain: 'ECDHE and signatures solve key agreement and authentication; AES-GCM or ChaCha20 then encrypt bulk data far more efficiently.',
    },
    {
      q: 'Which ClientHello extension lets one IP address serve certificates for many different hostnames?',
      options: ['ALPN', 'HSTS', 'SNI', 'OCSP stapling'],
      answer: 2,
      explain: 'Server Name Indication carries the requested hostname so the server can choose the right certificate. ALPN negotiates the application protocol.',
    },
    {
      q: 'Your Java service fails with “unable to find valid certification path” for an API that works in Chrome. What is the most likely fix?',
      options: [
        'Disable certificate verification in the HTTP client',
        'Switch the API call to plain HTTP',
        'Increase the TLS handshake timeout',
        'Configure the server to send the full chain including intermediate certificates',
      ],
      answer: 3,
      explain: 'Browsers often fill in missing intermediates; most libraries don’t. Serving the full chain fixes it without weakening security.',
    },
    {
      q: 'A firewall has rules: 1) allow any → web tcp 443, 2) allow any → any tcp 0-65535, 3) deny any → db tcp 5432. What happens to an Internet packet to the database on 5432?',
      options: [
        'Allowed by rule 2, because the first match wins',
        'Denied by rule 3, because deny rules always take priority',
        'Denied, because the database is in a DMZ',
        'Allowed only if the firewall is stateless',
      ],
      answer: 0,
      explain: 'Rules are evaluated top to bottom and the first match wins, so the broad allow in rule 2 shadows the deny. Put specific rules first and end with default deny.',
    },
    {
      q: 'What does a stateful firewall do that a stateless packet filter doesn’t?',
      options: [
        'Inspects HTTP bodies for SQL injection',
        'Tracks connections and automatically allows reply packets for established, permitted flows',
        'Encrypts traffic between zones',
        'Assigns IP addresses to clients',
      ],
      answer: 1,
      explain: 'Connection tracking lets return traffic through without broad inbound rules. Inspecting HTTP bodies is a WAF’s job.',
    },
    {
      q: 'On a café Wi-Fi, `arp -a` shows your gateway 192.168.1.1 now has the same MAC as another device. What is happening and what protects you most?',
      options: [
        'DHCP lease renewal; nothing to worry about',
        'A DNS cache poisoning attack; flush your DNS cache',
        'Likely ARP spoofing (MITM); HTTPS with valid certificates and HSTS keep your traffic safe',
        'A SYN flood; enable SYN cookies on your laptop',
      ],
      answer: 2,
      explain: 'A gateway IP mapped to another host’s MAC is a sign of ARP spoofing. TLS (enforced by HSTS) means the on-path attacker sees only ciphertext and can’t impersonate sites.',
    },
    {
      q: 'Your site is hit by 1.5 Tbps of UDP reflection traffic. Which mitigation actually helps?',
      options: [
        'Adding more rate-limit rules in the application',
        'Enabling SYN cookies on the origin',
        'Changing the web server to a non-standard port',
        'Routing traffic through an anycast CDN or scrubbing service with enough capacity',
      ],
      answer: 3,
      explain: 'Volumetric floods saturate your link before your servers see them, so they must be absorbed upstream by a network with far more capacity.',
    },
  ],
  terms: {
    AES: { full: 'Advanced Encryption Standard', desc: 'The most widely used symmetric block cipher; TLS uses it in GCM mode.' },
    GCM: { full: 'Galois/Counter Mode', desc: 'An authenticated encryption mode that both encrypts and integrity-protects data.' },
    PSK: { full: 'Pre-Shared Key', desc: 'In TLS 1.3, a key from an earlier session used to resume quickly (and enable 0-RTT).' },
    ECH: { full: 'Encrypted ClientHello', desc: 'TLS extension that encrypts the ClientHello, including the SNI hostname.' },
    ACME: { full: 'Automatic Certificate Management Environment', desc: 'Protocol (used by Let’s Encrypt) to issue and renew certificates automatically.' },
    PEM: { full: 'Privacy-Enhanced Mail format', desc: 'Base64 text encoding for certificates and keys, between BEGIN/END lines.' },
    OCSP: { full: 'Online Certificate Status Protocol', desc: 'Lets clients check whether a certificate has been revoked.' },
    mTLS: { full: 'Mutual TLS', desc: 'TLS where both client and server present certificates to authenticate each other.' },
    MFA: { full: 'Multi-Factor Authentication', desc: 'Login requiring two or more factors, such as a password plus a hardware key.' },
    SSO: { full: 'Single Sign-On', desc: 'One login, via an identity provider, that grants access to many applications.' },
    OWASP: { full: 'Open Worldwide Application Security Project', desc: 'Non-profit known for the Top 10 web risks and the Core Rule Set for WAFs.' },
    SQLi: { full: 'SQL injection', desc: 'An attack that smuggles SQL into input so the database runs it.' },
    SQL: { full: 'Structured Query Language', desc: 'The language used to query relational databases.' },
    DAI: { full: 'Dynamic ARP Inspection', desc: 'Switch feature that drops ARP replies not matching DHCP snooping bindings.' },
    RSA: { full: 'Rivest–Shamir–Adleman', desc: 'A classic public-key algorithm used for signatures and (before TLS 1.3) key exchange.' },
    ECDSA: { full: 'Elliptic Curve Digital Signature Algorithm', desc: 'Public-key signature scheme with small keys, common in TLS certificates.' },
    NTP: { full: 'Network Time Protocol', desc: 'Synchronises clocks; misconfigured NTP servers can be abused for DDoS amplification.' },
  },
};

export default chapter;
