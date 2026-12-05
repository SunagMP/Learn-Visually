import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson 1: IPv4 addressing (IpBits widget) ───────────────────────── */
const ipv4Addressing: Lesson = {
  id: 'ipv4-addressing',
  title: 'IPv4 Addresses',
  minutes: 10,
  level: 'Beginner',
  summary: 'A MAC address finds a device on your local cable. An IP address finds it anywhere on Earth. Here is how those four numbers work.',
  bigIdea: 'An IP address is like a home address on a letter: the street part gets it to the right neighbourhood, and the house number gets it to the right door.',
  learn: [
    'What an IPv4 address is: four numbers from 0 to 255',
    'How a computer sees those numbers as 1s and 0s',
    'The “street” part and the “house number” part of an address',
    'Private, public and “talk to yourself” addresses',
    'What the default gateway is, and how to see your own settings',
  ],
  visual: { type: 'custom', widget: 'IpBits' },
  steps: [
    {
      label: 'Why IP',
      tag: 'problem',
      title: 'Name tags don’t work for the whole planet',
      body: 'In the last chapter, switches used **MAC addresses** (name tags for network cards). That works in one building. But a name tag doesn’t say *where* you are. No router could keep a list of every name tag on Earth! So networks add a second address that depends on location: the **IP address**. Your laptop at home might be `192.168.1.20`.',
      analogy: 'Your name stays the same wherever you go. But to get a letter, people need your home address, and that changes when you move house.',
      deeper:
        'In the last chapter, switches delivered frames using **MAC addresses**. That works on one LAN, but a MAC is a flat serial number. It says nothing about *where* a device is, so no router could hold a table of every MAC on Earth.\n\nThe network layer adds a second, **logical** address that is handed out by location: the IP address. Your laptop at home might be `192.168.1.20`.',
      callout: { kind: 'key', text: 'MAC = who you are (it stays the same). IP = where you are (it changes). Take your laptop to a café and the IP changes, but the MAC doesn’t.' },
      scene: { ip: '192.168.1.20' },
    },
    {
      label: 'Octets',
      tag: 'concept',
      title: 'Four numbers, each 0–255',
      body: 'An IPv4 address is four numbers with dots between them, like `203.0.113.45`. Each number is called an **octet** (a group of 8 bits, the 1s and 0s computers use). Eight bits can only count from 0 to 255. So `192.168.1.300` is not a real address, because 300 is too big. Four octets give about **4.3 billion** different addresses.',
      analogy: 'It’s like a code lock with four wheels, where each wheel only goes from 0 to 255.',
      deeper:
        'An IPv4 address is written in **dotted decimal**: four numbers separated by dots, like `203.0.113.45`. Each number is one **octet**, 8 bits, so it can only range from 0 to 255.\n\nThat is why `192.168.1.300` is not a valid address: 300 does not fit in 8 bits. Four octets × 8 bits = **32 bits** in total, which allows about **4.3 billion** addresses.',
      scene: { ip: '203.0.113.45' },
    },
    {
      label: 'Binary',
      tag: 'technique',
      title: 'Reading the 1s and 0s',
      body: 'Computers see each number as 8 little switches, each on (1) or off (0). Each switch has a value: **128, 64, 32, 16, 8, 4, 2, 1**. Add up the ones that are on. For example, `172` = 128 + 32 + 8 + 4, which is `10101100`. And `16` is `00010000`. Type your own address into the widget and watch the switches flip.',
      analogy: 'Think of 8 light switches with price tags on them. Turn some on, add up their prices, and that’s your number.',
      deeper:
        'Computers see the address as one 32-bit number. Each bit in an octet has a place value: **128 64 32 16 8 4 2 1**. Add up the places that are 1.\n\n- `172` = 128 + 32 + 8 + 4 = `10101100`\n- `16` = `00010000`\n- `200` = 128 + 64 + 8 = `11001000`\n\nType your own address into the widget and watch the bits change.',
      callout: { kind: 'tip', text: 'Learn these handy numbers: 128, 192, 224, 240, 248, 252, 254, 255. They pop up all the time in subnet masks.' },
      scene: { ip: '172.16.200.1' },
    },
    {
      label: 'Net vs host',
      tag: 'concept',
      title: 'Street part + house number',
      body: 'Every IP address has two parts. The **network part** (on the left) is shared by every device on the same local network. The **host part** (on the right) is different for each device. In `10.20.30.40/24`, the `/24` means the first 24 bits (`10.20.30`) are the network. The last part, `.40`, is the device. Routers only look at the network part.',
      analogy: 'It’s like “Maple Street, house 40”. The mail truck only cares about the street. The house number matters once it gets there.',
      deeper:
        'Every IP address is split into two parts, like a street name and a house number:\n\n- the **network part** (leftmost bits) is shared by every device on the same subnet;\n- the **host part** (the remaining bits) is unique to each device.\n\nIn `10.20.30.40/24`, the first 24 bits (`10.20.30`) name the network and the last 8 bits (`.40`) name the host. Routers only care about the network part. The next lesson shows how the split is chosen.',
      scene: { ip: '10.20.30.40' },
    },
    {
      label: 'Private',
      tag: 'concept',
      title: 'Private addresses',
      body: 'Three groups of addresses are kept **private**. They are never used on the public Internet:\n\n- `10.x.x.x`\n- `172.16.x.x` to `172.31.x.x`\n- `192.168.x.x`\n\nAnyone can use them at home or at work. That’s why millions of homes have a router at `192.168.1.1`. Try `172.32.0.1` in the widget: it’s public!',
      analogy: 'Think of room numbers inside a hotel. Lots of hotels have a “Room 101”. It only makes sense inside that hotel.',
      deeper:
        'Three blocks are reserved for private networks and are **never routed on the public Internet**:\n\n- `10.0.0.0/8` (10.0.0.0 to 10.255.255.255)\n- `172.16.0.0/12` (172.16.0.0 to 172.31.255.255)\n- `192.168.0.0/16` (192.168.0.0 to 192.168.255.255)\n\nAnyone can reuse them, which is why millions of homes have a `192.168.1.1`. The widget shows `172.31.255.254` as private. Change it to `172.32.0.1` and it becomes public.',
      callout: { kind: 'warn', text: 'The private 172 group stops at 172.31. A very common mistake is thinking all 172 addresses are private.' },
      scene: { ip: '172.31.255.254' },
    },
    {
      label: 'Loopback',
      tag: 'concept',
      title: '127.0.0.1: talking to yourself',
      body: 'Addresses starting with `127` are **loopback** addresses. A message sent there never leaves your computer. It turns straight around and comes back. The name `localhost` means `127.0.0.1`. That’s why a website you build on `localhost` works even with Wi-Fi off. But your phone can’t reach it, because it only exists inside your computer.',
      analogy: 'It’s like writing a note and putting it in your own pocket. It never leaves you.',
      deeper:
        'The whole `127.0.0.0/8` block is **loopback**. Packets sent there never leave your machine; the OS turns them straight around. `localhost` resolves to `127.0.0.1` (and `::1` in IPv6).\n\nThat is why `npm run dev` on `localhost:5173` works with the Wi-Fi switched off, and why a server bound to `127.0.0.1` can’t be reached from your phone.',
      scene: { ip: '127.0.0.1' },
    },
    {
      label: 'Public',
      tag: 'concept',
      title: 'Public addresses, and a few special ones',
      body: 'Every address that isn’t kept aside is **public**. Public addresses are unique in the whole world, like Google’s `8.8.8.8`. Your home usually gets just one public address from your **ISP** (your Internet company). A few other special ones:\n\n- `169.254.x.x` means your computer couldn’t get an address.\n- `100.64.x.x` is used by ISPs inside their networks.\n- `0.0.0.0` means “any address”.',
      analogy: 'A public address is like a hotel’s street address: only one building in the world has it, and anyone can send mail there.',
      deeper:
        'Anything not reserved is **public**: globally unique and routable, like Google’s DNS at `8.8.8.8`. Your home router usually holds one public address from your ISP and shares it among your devices with NAT (lesson 4).\n\nOther blocks worth recognising:\n- `169.254.0.0/16`: **link-local**. Seeing it on your laptop means DHCP failed.\n- `100.64.0.0/10`: carrier-grade NAT space used by ISPs.\n- `0.0.0.0`: "this host / any address".',
      scene: { ip: '8.8.8.8' },
    },
    {
      label: 'Gateway',
      tag: 'concept',
      title: 'The default gateway: your way out',
      body: 'Before sending, your laptop asks: *is this address on my own local network?* If yes, it sends the message straight there. If not, it hands it to the **default gateway** (your router, usually `192.168.1.1`). The message still says the far-away address inside. Only the envelope goes to the router first. Then the router takes over.',
      analogy: 'It’s like a letter for another country. You don’t walk it there. You drop it at your local post office, and they handle the rest.',
      deeper:
        'Before sending, your laptop asks one question: *is the destination on my own subnet?* If it is, it ARPs for the destination’s MAC and delivers directly. If not, it sends the frame to the **default gateway**, usually your router at `192.168.1.1`.\n\nThe IP packet stays addressed to the far server; only the Ethernet frame is addressed to the router’s MAC. The router takes it from there.',
      callout: { kind: 'key', text: 'If the gateway is wrong, you can reach devices at home but nothing on the Internet. It’s one of the first things to check.' },
      scene: { ip: '192.168.1.1' },
    },
    {
      label: 'Your IP',
      tag: 'example',
      title: 'Find your own address',
      body: 'You can see your own settings! On Windows, type `ipconfig`. On Linux, type `ip addr`. On a Mac, try `ipconfig getifaddr en0`. You’ll see something like:\n\n- `IPv4 Address: 192.168.1.20`\n- `Subnet Mask: 255.255.255.0`\n- `Default Gateway: 192.168.1.1`\n\nTo see the address the rest of the world sees, type `curl ifconfig.me`. It will be different!',
      analogy: 'It’s like checking the address on your own front door, and then asking a friend what address they write on letters to you.',
      deeper:
        'Windows: `ipconfig` (add `/all` for MAC, DHCP and DNS servers). Linux: `ip addr` and `ip route`. macOS: `ifconfig` or `ipconfig getifaddr en0`.\n\nTypical output:\n- `IPv4 Address: 192.168.1.20`\n- `Subnet Mask: 255.255.255.0`\n- `Default Gateway: 192.168.1.1`\n\nTo see the *public* address the world sees, run `curl ifconfig.me`. It will be different, thanks to NAT.',
      scene: { ip: '192.168.1.20' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- An IPv4 address is four numbers, each from 0 to 255.\n- It has a **network part** (the street) and a **host part** (the house).\n- `10`, `172.16–31` and `192.168` are **private**.\n- `127.0.0.1` means “this computer”.\n- Messages for far-away places go to the **default gateway**.',
      deeper:
        '- An IPv4 address is **32 bits**, written as 4 octets from 0 to 255.\n- It has a **network part** (shared) and a **host part** (unique).\n- `10/8`, `172.16/12` and `192.168/16` are **private**; `127/8` is **loopback**; `169.254/16` means DHCP failed.\n- Off-subnet traffic goes to the **default gateway**.\n\nTry it: put `169.254.10.10` into the widget, then run `ipconfig` / `ip addr` and check your own address.',
      scene: { ip: '169.254.10.10' },
    },
  ],
  devNotes: [
    'Bind dev servers to `127.0.0.1` for local-only access and `0.0.0.0` when a phone or container on the LAN must reach them.',
    'Parse and compare addresses with a library (`ipaddress` in Python, `net.ParseIP` / `netip` in Go, `System.Net.IPAddress` in .NET), not regexes or string prefixes.',
    'Behind a proxy or load balancer, the socket’s peer address is the proxy. Read the real client IP from `X-Forwarded-For`, but only from proxies you trust.',
    'Store IP addresses in a column type that can hold IPv6 too (e.g. PostgreSQL `inet`); a `VARCHAR(15)` breaks the day IPv6 arrives.',
  ],
  interview: [
    {
      q: 'What is the difference between a MAC address and an IP address?',
      a: 'A **MAC** is a 48-bit Layer 2 identifier assigned to the network interface. It is flat and only meaningful on the local link. An **IP** address is a Layer 3 logical address assigned by the network (DHCP or static) and structured hierarchically, so routers can aggregate routes. Frames are re-addressed with new MACs at every hop; the IP addresses stay end to end (NAT aside).',
    },
    {
      q: 'Name the private IPv4 ranges and explain why they exist.',
      a: 'RFC 1918 reserves `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. Internet routers do not route them, so any organisation can reuse them internally without coordination. That slowed IPv4 exhaustion, but it relies on NAT to reach the public Internet, and overlapping ranges make VPNs and network peering harder.',
    },
    {
      q: 'Your laptop shows the address 169.254.33.7. What does that tell you?',
      a: 'It is an IPv4 **link-local** (APIPA) address. The OS assigned it to itself because it got no answer from a DHCP server. Check the cable or Wi-Fi association, whether the DHCP server is running and has free leases, and any VLAN mismatch. You can reach other link-local hosts on the same segment but nothing routed.',
    },
  ],
  pitfalls: [
    'Assuming all of `172.x.x.x` is private. Only `172.16.0.0` to `172.31.255.255` is.',
    'Thinking the IP shown by `ipconfig` is the address websites see. Behind NAT they see your router’s public address.',
    'Believing an IP address identifies a person or device permanently. Addresses are leased, shared via NAT, and change when you move networks.',
  ],
};

/* ───────────────────────── Lesson 2: Subnetting & CIDR (SubnetCalc widget) ───────────────────────── */
const subnettingCidr: Lesson = {
  id: 'subnetting-cidr',
  title: 'Subnetting & CIDR',
  minutes: 14,
  level: 'Intermediate',
  summary: 'A number like /26 decides where the “street” part of an address ends and the “house number” begins. Learn to work it out in your head.',
  bigIdea: 'Subnetting is like dividing a long road into smaller streets: each street gets a name sign, and the houses on it get numbers.',
  learn: [
    'What a subnet mask is and what /24 means',
    'How to find the first address, the last address and how many devices fit',
    'How to split one network into four smaller ones',
    'Why networks are split up at all',
    'What the old A, B and C classes were, and why they went away',
  ],
  visual: { type: 'custom', widget: 'SubnetCalc' },
  steps: [
    {
      label: 'One big net',
      tag: 'problem',
      title: 'Sixteen million hosts on one network?',
      body: 'Imagine a company puts every device into one giant network, `10.0.0.0/8`. That’s room for over **16 million** devices! Every shout to everyone would reach every machine. One broken laptop could reach every important computer. And no one could tell which office an address belongs to. The fix is to cut it into smaller pieces called **subnets**.',
      analogy: 'Imagine one road with 16 million houses and no side streets. Finding anything would be a nightmare. You need smaller streets.',
      deeper:
        'Suppose a company puts every device into `10.0.0.0/8`. That is **16,777,214** possible hosts in a single broadcast domain. Every ARP request and DHCP broadcast would reach every machine, a compromised laptop could talk to every database, and nobody could tell from an address which office it belongs to.\n\nThe fix is to carve the space into smaller **subnets**. To do that you need a way to say where the network part ends.',
      scene: { ip: '10.0.4.12', prefix: 8 },
    },
    {
      label: 'Mask',
      tag: 'concept',
      title: 'The subnet mask: which part is the street?',
      body: 'A **subnet mask** is a pattern of 1s followed by 0s. The 1s mark the network part. The 0s mark the device part. `255.255.255.0` is 24 ones and then 8 zeros. Your computer mixes the address with the mask to find the network: `192.168.10.77` becomes `192.168.10.0`. If two devices get the same answer, they are neighbours and can talk directly.',
      analogy: 'It’s like covering the house number with your thumb. What’s left is the street name. Same street? You’re neighbours!',
      deeper:
        'A **subnet mask** is a 32-bit pattern of 1s followed by 0s. The 1s mark the network bits and the 0s the host bits. `255.255.255.0` is 24 ones then 8 zeros.\n\nTo find the network address, the OS does a bitwise **AND** of the IP and the mask: `192.168.10.77 AND 255.255.255.0 = 192.168.10.0`. If two hosts produce the same result, they are on the same subnet and can talk directly.',
      callout: { kind: 'key', text: 'Same network after using the mask? Send directly. Different? Send it to the default gateway (the router).' },
      scene: { ip: '192.168.10.77', prefix: 24 },
    },
    {
      label: 'CIDR',
      tag: 'concept',
      title: 'The slash: just count the 1s',
      body: 'Writing out masks is long. So we use a short way: a slash and the number of 1s. `/24` means `255.255.255.0`. `/16` means `255.255.0.0`. `/8` means `255.0.0.0`. So `172.16.40.9/16` is in the network `172.16.0.0`, with room for **65,534** devices. Drag the slider and watch the network part grow while the device part shrinks.',
      analogy: 'Think of “/24” as saying “the first 24 letters of the address are the street name”.',
      deeper:
        'Writing masks out is clumsy, so CIDR notation puts the number of network bits after a slash: `/24` means `255.255.255.0`, `/16` means `255.255.0.0`, `/8` means `255.0.0.0`.\n\n`172.16.40.9/16` therefore lives in network `172.16.0.0` with 16 host bits: **65,534** usable addresses. Drag the slider and see the green network bits grow while the host bits shrink.',
      scene: { ip: '172.16.40.9', prefix: 16 },
    },
    {
      label: 'Calculate',
      tag: 'technique',
      title: 'Working out a /26',
      body: 'Take `192.168.10.77/26`. A /26 leaves **6 bits** for devices, so each block holds **64** addresses. The blocks start at .0, .64, .128 and .192. 77 falls between 64 and 127. So:\n\n- the network is `192.168.10.64`\n- the last (broadcast) address is `.127`\n- devices can use .65 to .126 (**62** of them)',
      analogy: 'Picture a street cut into blocks of 64 houses. House 77 sits in the block that runs from 64 to 127.',
      deeper:
        'Take `192.168.10.77/26`. A /26 leaves **6 host bits**, so each block holds 2⁶ = **64** addresses. Shortcut: the block size is 256 minus the mask octet (`255.255.255.192`, so 256 − 192 = 64).\n\nBlocks start at multiples of 64: .0, .64, .128, .192. Since 77 falls in .64 to .127:\n- network `192.168.10.64`\n- broadcast `192.168.10.127`\n- usable hosts .65 to .126 (**62**).',
      callout: { kind: 'tip', text: 'Recipe: block size = 2 to the power of the device bits. Round your number down to a multiple of the block size: that’s the network. Add block size minus 1 for the last address.' },
      scene: { ip: '192.168.10.77', prefix: 26 },
    },
    {
      label: 'Hosts',
      tag: 'technique',
      title: 'Why “minus two”?',
      body: 'Each subnet keeps **two addresses** for itself:\n\n- the first one (all 0s) is the **network address**, the name of the subnet itself\n- the last one (all 1s) is the **broadcast address**, for shouting to everyone\n\nSo a /28 has 16 addresses but only **14** for devices. For `10.1.1.200/28`, the network is `.192` and the broadcast is `.207`.',
      analogy: 'It’s like a street where the first post holds the street sign and the last post holds a loudspeaker. The houses go in between.',
      deeper:
        'Usable hosts = **2^(32 − prefix) − 2**. Two addresses in each subnet are reserved:\n\n- all host bits 0 = the **network address** (names the subnet itself)\n- all host bits 1 = the **broadcast address** (reaches everyone on it)\n\n`10.1.1.200/28`: 4 host bits gives 16 addresses and **14** hosts. The block size is 16, so the network is `10.1.1.192` and the broadcast is `10.1.1.207`. Check it in the widget.',
      scene: { ip: '10.1.1.200', prefix: 28 },
    },
    {
      label: 'Split /24',
      tag: 'example',
      title: 'Cutting a /24 into four /26s',
      body: 'Every bit you add to the slash number **halves** the subnet. Go from /24 to /26 (2 more bits) and you get **4** subnets of 64:\n\n- `.0/26` (devices .1 to .62)\n- `.64/26` (.65 to .126)\n- `.128/26` (.129 to .190)\n- `.192/26` (.193 to .254)\n\nGive one to Engineering, one to Sales, one to guests, and keep one spare.',
      analogy: 'It’s like cutting a pizza in half, then in half again. Now you have four equal slices to share out.',
      deeper:
        'Every bit you add to the prefix **halves** the subnet. Borrowing 2 bits turns one /24 into 2² = **4** subnets of 64:\n\n- `192.168.10.0/26` (hosts .1 to .62)\n- `192.168.10.64/26` (.65 to .126)\n- `192.168.10.128/26` (.129 to .190)\n- `192.168.10.192/26` (.193 to .254)\n\nAddress `.200` sits in the last one. Give one /26 to Engineering, one to Sales, one to Wi-Fi guests and keep one spare.',
      scene: { ip: '192.168.10.200', prefix: 26 },
    },
    {
      label: 'Why',
      tag: 'tradeoff',
      title: 'Why subnet at all?',
      body: '- **Less noise**: fewer devices hear each shout.\n- **Safety**: messages between subnets pass through a router, where you can set rules.\n- **Order**: an address can tell you the office and the floor.\n- **Shorter lists**: a router can say “all of these” in one line.\n\nThe cost is planning. Subnets that are too small run out of addresses.',
      analogy: 'Think of splitting a town into neighbourhoods. It’s quieter, easier to guard, and you know where everything is.',
      deeper:
        '- **Smaller broadcast domains**: less ARP and DHCP noise.\n- **Security**: traffic between subnets passes through a router or firewall where you can apply ACLs.\n- **Organisation**: `10.20.3.0/24` = Pune office, floor 3. Addresses carry meaning.\n- **Route aggregation**: a router can advertise one `/16` instead of 256 `/24`s.\n\nThe cost is planning. Subnets that are too small run out of addresses, and overlapping ranges make later VPN or VPC peering painful.',
      scene: { ip: '10.20.3.15', prefix: 24 },
    },
    {
      label: 'Tiny nets',
      tag: 'concept',
      title: 'Really small subnets',
      body: 'At the tiny end:\n\n- **/30**: 4 addresses, 2 for devices. Perfect for a cable joining just two routers.\n- **/31**: 2 addresses, and both can be used on a two-router link.\n- **/32**: exactly one address. Used in rules that allow or block one single computer, like `203.0.113.9/32`.',
      analogy: 'It’s like a tiny lane with only two houses, or one house with its own private sign.',
      deeper:
        'At the small end:\n\n- **/30**: 4 addresses, 2 usable. The classic choice for a router-to-router link: `10.255.0.1` and `10.255.0.2`.\n- **/31**: 2 addresses, both usable on point-to-point links (RFC 3021), with no network or broadcast address wasted.\n- **/32**: exactly one host. Used in firewall rules, loopbacks and routes to a single IP, like an allow-list entry `203.0.113.9/32`.',
      scene: { ip: '10.255.0.1', prefix: 30 },
    },
    {
      label: 'Classes',
      tag: 'concept',
      title: 'History: the old A, B and C sizes',
      body: 'Before 1993, the first number of an address fixed its size. **Class A** was huge (16 million). **Class B** held 65,534. **Class C** held 254. A company needing 2,000 addresses had to take a whole Class B, wasting over 60,000! **CIDR** (the slash system) fixed this, so a network can be any size. People still say “a class C” to mean a /24.',
      analogy: 'Imagine shoes only came in baby, adult and giant sizes. Most people would get a bad fit. The slash system is like shoes in every size.',
      deeper:
        'Before 1993, the first bits of an address fixed its size:\n\n- **Class A** 1–126.x: /8, 16 million hosts\n- **Class B** 128–191.x: /16, 65,534 hosts\n- **Class C** 192–223.x: /24, 254 hosts\n- D (224–239) multicast, E (240+) reserved\n\nAn organisation needing 2,000 addresses got a whole Class B and wasted 63,000. CIDR (1993) removed the classes so any prefix length can be used. You still hear "a class C" said loosely to mean a /24.',
      callout: { kind: 'warn', text: 'Classes are history. Always say the slash number, because `150.10.4.2` is not automatically a /16 any more.' },
      scene: { ip: '150.10.4.2', prefix: 16 },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- The slash number `/n` tells you how many bits are the network part.\n- Devices that fit = 2 to the power of the leftover bits, minus 2.\n- Round down to the block size to find the network.\n- Each extra slash bit cuts a subnet in half: one /24 = four /26s.',
      deeper:
        '- The prefix `/n` = n network bits; the mask has n 1s.\n- Hosts = 2^(32−n) − 2; block size = 256 − mask octet.\n- Network = round down to the block; broadcast = network + block − 1.\n- Each extra prefix bit halves the subnet: one /24 = four /26s.\n\nCloud example: VPC `10.0.0.0/16` split into `/20`s. Check `10.0.17.5/20` in the widget: network `10.0.16.0`, broadcast `10.0.31.255`, 4,094 hosts.',
      scene: { ip: '10.0.17.5', prefix: 20 },
    },
  ],
  devNotes: [
    'Use `ipaddress.ip_network("10.0.0.0/16").subnets(new_prefix=20)` in Python (or `ipcalc` / `sipcalc` on the CLI) instead of computing ranges by hand in scripts.',
    'Cloud providers reserve extra addresses: AWS takes **5** per subnet (network, router, DNS, future, broadcast), so a /28 gives you 11, not 14.',
    'Plan VPC, Docker and Kubernetes ranges so they never overlap with office or VPN ranges. Docker’s default `172.17.0.0/16` collides with many corporate networks.',
    'Allow-lists and security groups take CIDRs: `/32` for one IP, `0.0.0.0/0` for everyone. Double-check which one you typed.',
  ],
  interview: [
    {
      q: 'Given 172.16.5.130/25, what are the network address, broadcast address and number of usable hosts?',
      a: 'A /25 leaves 7 host bits, so the block size is 128 and the mask is `255.255.255.128`. 130 falls in the 128–255 block, so the network is **172.16.5.128**, the broadcast is **172.16.5.255**, and there are 2⁷ − 2 = **126** usable hosts (.129 to .254).',
    },
    {
      q: 'You need at least 50 subnets, each with at least 200 hosts, inside 10.0.0.0/16. What prefix do you use?',
      a: '200 hosts needs 8 host bits (2⁸ − 2 = 254), so each subnet is a **/24**. A /16 split into /24s gives 2⁸ = 256 subnets, which covers the 50 required. If you wanted to leave room for growth per subnet, /23 (510 hosts, 128 subnets) also works.',
    },
    {
      q: 'Why did CIDR replace classful addressing?',
      a: 'Classful addressing only offered /8, /16 or /24 blocks, which wasted huge amounts of space (a 2,000-host company got 65,534 addresses) and bloated routing tables with many separate Class C routes. CIDR allows any prefix length, so allocations match real need, and lets providers aggregate many customers into one advertised supernet.',
    },
  ],
  pitfalls: [
    'Forgetting the network and broadcast addresses and assigning `.0` or `.255` (in a /24) to a host.',
    'Assuming bigger prefix = bigger network. It is the opposite: a /28 is much smaller than a /16.',
    'Picking a block that is not aligned, e.g. `192.168.10.50/26`. The real network is `192.168.10.0/26`, and tools may silently "correct" it.',
  ],
};

/* ───────────────────────── Lesson 3: Routing & forwarding (topology) ───────────────────────── */
const r1Table = {
  title: 'R1 routing table',
  cols: ['Prefix', 'Next hop', 'Iface'],
  rows: [
    ['10.1.0.0/24', 'direct', 'eth0'],
    ['10.4.0.0/16', 'R3', 'eth2'],
    ['10.4.7.0/24', 'R2', 'eth1'],
    ['0.0.0.0/0', 'R2', 'eth1'],
  ],
  corner: 'tl' as const,
};

const routingForwarding: Lesson = {
  id: 'routing-forwarding',
  title: 'Routing & Forwarding',
  minutes: 13,
  level: 'Intermediate',
  summary: 'No router knows the whole journey. Each one checks the address, picks the next stop, and passes the message along.',
  bigIdea: 'Routing is like sending a letter through post offices: each office reads the address, picks the next office that is closer, and passes the letter on.',
  learn: [
    'What a router does and what its routing table holds',
    'How a router picks the best match when several fit',
    'The “everything else” route, 0.0.0.0/0',
    'Why each router only picks the next stop, and how TTL stops endless loops',
    'Routes typed by hand vs routes routers learn by themselves',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 80, y: 320, label: 'Laptop', sub: '10.1.0.20', info: 'Its gateway is R1 (10.1.0.1). It has no idea how the rest of the network looks.' },
      { id: 'r1', kind: 'router', x: 230, y: 320, label: 'R1', sub: '10.1.0.1', info: 'Edge router of the office LAN. Three interfaces: eth0 (LAN), eth1 to R2, eth2 to R3.' },
      { id: 'r2', kind: 'router', x: 420, y: 220, label: 'R2', info: 'Core router with a link to the data-centre router R4 and to the Internet.' },
      { id: 'r3', kind: 'router', x: 420, y: 370, label: 'R3', info: 'Backup path to the data centre.' },
      { id: 'r4', kind: 'router', x: 590, y: 300, label: 'R4', info: 'Data-centre router in front of the 10.4.x.x networks.' },
      { id: 'srv', kind: 'server', x: 720, y: 300, label: 'App server', sub: '10.4.7.9', info: 'Lives in 10.4.7.0/24 inside the data centre.' },
      { id: 'net', kind: 'cloud', x: 600, y: 100, label: 'Internet', info: 'Everything that is not a 10.x route goes this way.' },
    ],
    links: [
      { from: 'pc', to: 'r1' },
      { from: 'r1', to: 'r2' },
      { from: 'r1', to: 'r3' },
      { from: 'r2', to: 'r4' },
      { from: 'r3', to: 'r4' },
      { from: 'r4', to: 'srv' },
      { from: 'r2', to: 'net' },
    ],
  },
  steps: [
    {
      label: 'Off-net',
      tag: 'problem',
      title: 'The destination is not on my subnet',
      body: 'Your laptop, `10.1.0.20`, wants to reach an app server at `10.4.7.9`. The laptop checks its mask and sees the server is on a **different network**. So it does the one thing it knows. It hands the message to its **default gateway**, router R1. Now the laptop is done. Getting across the network is the **routers’** job.',
      analogy: 'It’s like dropping a letter at your local post office. You don’t need to know the way. That’s their job now.',
      deeper:
        'The laptop (`10.1.0.20/24`) wants to reach the app server at `10.4.7.9`. AND-ing with its mask shows the server is on a different network, so the laptop does the only thing it knows: hand the packet to its **default gateway**, R1.\n\nFrom here the laptop is out of the picture. Getting across the network is now the job of the **routers**.',
      scene: {
        hide: ['net'],
        active: ['pc', 'r1'],
        packets: [{ path: ['pc', 'r1'], label: 'dst 10.4.7.9', tone: 'req' }],
        zones: [{ label: '10.1.0.0/24', x: 30, y: 262, w: 100, h: 140, tone: 'req' }],
      },
    },
    {
      label: 'Router',
      tag: 'concept',
      title: 'A router connects networks',
      body: 'A **router** is a box plugged into several networks at once. A switch moves frames inside one network, using MAC addresses. A router is different. It opens the frame, reads the **IP address** inside, and chooses which way to send it. Then it wraps it in a fresh frame for the next cable. It chooses using its **routing table**.',
      analogy: 'Think of a post office that sits where several towns meet. It reads the address and sends each letter towards the right town.',
      deeper:
        'A **router** is a device with interfaces in several networks. Unlike a switch, which forwards frames by MAC inside one LAN, a router works at Layer 3: it removes the Ethernet frame, reads the **destination IP**, decides which interface to send the packet out of, and wraps it in a fresh frame for the next link.\n\nThat decision comes from one data structure: the **routing table**.',
      callout: { kind: 'key', text: 'A switch asks: “which port has this MAC?” A router asks: “which neighbour is closer to this network?”' },
      scene: {
        hide: ['net'],
        active: ['r1'],
        hot: ['r1-r2', 'r1-r3'],
        notes: [{ at: 'r1', text: 'eth0 → LAN\neth1 → R2, eth2 → R3', pos: 'bottom' }],
      },
    },
    {
      label: 'Table',
      tag: 'concept',
      title: 'What’s in a routing table?',
      body: 'Each line says: *to reach these addresses, send to this next router, using this cable*. Lines come from three places:\n\n- **connected**: networks the router is plugged straight into\n- **static**: typed in by a person\n- **dynamic**: learned from other routers\n\nSee your computer’s own table with `route print` on Windows or `ip route` on Linux.',
      analogy: 'It’s like a sorting chart on the post office wall: “Letters for North Town go to van 1. Letters for East Town go to van 2.”',
      deeper:
        'Each entry says: *to reach this prefix, send to this next hop via this interface*. Entries come from three places:\n\n- **connected**: networks the router is directly attached to (`10.1.0.0/24`)\n- **static**: typed in by an admin\n- **dynamic**: learned from neighbours via a routing protocol\n\nSee yours with `route print` (Windows), `ip route` (Linux) or `netstat -rn` (macOS).',
      scene: {
        active: ['r1'],
        tables: [r1Table],
      },
    },
    {
      label: 'Longest',
      tag: 'technique',
      title: 'The most exact match wins',
      body: 'The address `10.4.7.9` matches **three** lines: `10.4.0.0/16`, `10.4.7.0/24` and `0.0.0.0/0`. Which one wins? The router always picks the **most exact** one, the line with the biggest slash number. `/24` beats `/16`, and `/16` beats `/0`. So R1 sends the message to **R2**, even though another route through R3 would also fit.',
      analogy: 'Imagine sorting chart lines that say “this country”, “this city” and “Maple Street”. You follow the Maple Street line, because it is the most exact.',
      deeper:
        'Destination `10.4.7.9` matches **three** entries: `10.4.0.0/16`, `10.4.7.0/24` and `0.0.0.0/0`. Which wins?\n\nThe router always picks the **most specific** match: the one with the longest prefix. `/24` beats `/16` beats `/0`. So R1 sends the packet to **R2**, even though a broader route via R3 also covers it.',
      callout: { kind: 'key', text: 'This “longest match wins” rule is the main rule of passing messages on the Internet. A more exact route always beats a broader one.' },
      scene: {
        active: ['r1', 'r2'],
        hot: ['r1-r2'],
        tables: [{ ...r1Table, hi: [2] }],
        packets: [{ path: ['pc', 'r1', 'r2'], label: 'dst 10.4.7.9', tone: 'req' }],
      },
    },
    {
      label: 'Another',
      tag: 'example',
      title: 'New address, new path',
      body: 'Now the laptop sends to `10.4.2.5`. It does **not** match `10.4.7.0/24`, because the third number is different. But it does match `10.4.0.0/16` and `0.0.0.0/0`. The /16 is more exact, so R1 sends it to **R3**. R3 passes it on to R4. Same router, same table, different answer. Every message is checked **on its own**.',
      analogy: 'It’s like two letters for the same city but different streets. The sorting chart can send them in two different vans.',
      deeper:
        'Now the laptop sends to `10.4.2.5`. It does **not** match `10.4.7.0/24` (the third octet differs), but it does match `10.4.0.0/16` and `0.0.0.0/0`. The /16 is longer, so R1 forwards to **R3**, which passes it on to R4.\n\nSame router, same table, different answer. Every packet is looked up **on its own**.',
      scene: {
        active: ['r1', 'r3'],
        hot: ['r1-r3', 'r3-r4'],
        tables: [{ ...r1Table, hi: [1] }],
        packets: [{ path: ['pc', 'r1', 'r3', 'r4'], label: 'dst 10.4.2.5', tone: 'data' }],
      },
    },
    {
      label: 'Default',
      tag: 'concept',
      title: '0.0.0.0/0: the “everything else” route',
      body: 'A route of `0.0.0.0/0` matches **every** address. But it is the least exact match possible. So it only wins when nothing else fits. That is the **default route**. A message for a Google server matches nothing special, so it follows the default to R2 and out to the Internet. Your laptop’s “default gateway” is exactly this kind of route.',
      analogy: 'Think of a basket labelled “everything else” at the post office. Any letter that doesn’t fit a known town goes to the big central office.',
      deeper:
        'A prefix length of 0 matches **every** address, but it is the shortest possible match, so it only wins when nothing else does. That is the **default route**.\n\nA packet for `142.250.183.4` (a Google server) matches nothing specific, so it follows the default to R2 and out to the Internet. Your laptop’s “default gateway” is exactly this: a single `0.0.0.0/0` route.',
      scene: {
        active: ['r1', 'net'],
        hot: ['r1-r2', 'r2-net'],
        tables: [{ ...r1Table, hi: [3] }],
        packets: [{ path: ['pc', 'r1', 'r2', 'net'], label: 'dst 142.250.183.4', tone: 'req' }],
      },
    },
    {
      label: 'Hop by hop',
      tag: 'technique',
      title: 'Every router decides for itself',
      body: 'R1 doesn’t plan the whole trip. It only picks the **next stop**. When the message reaches R2, R2 checks its own table, finds `10.4.7.0/24 → R4`, and sends it on. R4 is plugged right into the server’s network, so it delivers it. This **hop-by-hop** idea is why the Internet can grow so big. No router needs to know the whole path.',
      analogy: 'It’s like a relay race. Each runner only needs to know who to pass the baton to next, not the whole route.',
      deeper:
        'R1 does not plan the route to the server. It only picks the **next hop**. When the packet reaches R2, R2 does its own lookup in its own table, finds `10.4.7.0/24 → R4`, and forwards. R4 sees the network is directly connected and delivers to the server.\n\nThis **hop-by-hop** design is why the Internet scales: no router needs to know the whole path, only the best neighbour for each prefix.',
      scene: {
        active: ['r2', 'r4', 'srv'],
        hot: ['r2-r4', 'r4-srv'],
        tables: [
          {
            title: 'R2 routing table',
            cols: ['Prefix', 'Next hop', 'Iface'],
            rows: [
              ['10.1.0.0/24', 'R1', 'eth0'],
              ['10.4.7.0/24', 'R4', 'eth1'],
              ['0.0.0.0/0', 'ISP', 'eth2'],
            ],
            hi: [1],
            corner: 'tl',
          },
        ],
        packets: [{ path: ['r2', 'r4', 'srv'], label: 'dst 10.4.7.9', tone: 'req' }],
      },
    },
    {
      label: 'TTL',
      tag: 'concept',
      title: 'TTL: a stop counter against loops',
      body: 'What if two routers point at each other by mistake? A message could bounce between them forever. To stop that, every message carries a **TTL** (a counter of how many stops it has left). Each router takes away **1**. At 0, the message is thrown away, and a “time’s up” note is sent back. Linux starts at 64, Windows at 128.',
      analogy: 'Imagine a letter stamped “10 stops max”. Each post office crosses one off. When none are left, they bin it and tell you.',
      deeper:
        'If two routers misconfigure their routes to point at each other, a packet could bounce between them forever. To prevent that, every IP packet carries a **TTL** (Time To Live). Every router **decrements it by 1** and drops the packet when it reaches 0, sending an ICMP “time exceeded” back.\n\nLinux starts at 64, Windows at 128. A reply arriving with `ttl=61` has crossed 3 routers.',
      callout: { kind: 'tip', text: 'Because the TTL changes at every stop, each router also has to redo the message’s check number.' },
      scene: {
        hide: ['net'],
        active: ['srv'],
        hot: ['pc-r1', 'r1-r2', 'r2-r4', 'r4-srv'],
        packets: [
          { path: ['pc', 'r1'], label: 'TTL 64', tone: 'req' },
          { path: ['r1', 'r2'], label: 'TTL 63', tone: 'req', delay: 1.1 },
          { path: ['r2', 'r4'], label: 'TTL 62', tone: 'req', delay: 2.2 },
          { path: ['r4', 'srv'], label: 'TTL 61', tone: 'ok', delay: 3.3 },
        ],
      },
    },
    {
      label: 'Static/dyn',
      tag: 'tradeoff',
      title: 'Typed by hand vs learned automatically',
      body: '**Static routes** are typed in by a person. They are simple, but they don’t notice when a cable breaks. That’s fine for a home router. **Dynamic routing** lets routers tell each other what they can reach. Here, the R2–R4 cable breaks, and a helper called **OSPF** finds the path through R3 in seconds. Between big companies on the Internet, a helper called **BGP** does this job.',
      analogy: 'It’s like a paper map versus a sat-nav. The paper map can’t see roadworks. The sat-nav hears about them and picks a new road.',
      deeper:
        '**Static routes** are typed by hand: simple and predictable, but they don’t react when a link dies. Fine for a home router or a small branch.\n\n**Dynamic routing protocols** let routers tell each other what they can reach and recompute paths automatically. Here the R2–R4 link fails and **OSPF** reroutes via R3 within seconds. OSPF runs *inside* one organisation; **BGP** connects organisations (autonomous systems) into the Internet and gets its own lesson later.',
      scene: {
        hide: ['net'],
        dim: ['r2'],
        active: ['r3'],
        hot: ['r1-r3', 'r3-r4'],
        notes: [{ at: 'r2', text: 'R2–R4 link down ✕\nOSPF recalculates', tone: 'bad', pos: 'top' }],
        packets: [{ path: ['pc', 'r1', 'r3', 'r4', 'srv'], label: 'rerouted', tone: 'ok' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- Messages for other networks go to the **default gateway**.\n- Routers check a **routing table** and pick the **most exact match**.\n- `0.0.0.0/0` is the “everything else” route.\n- Each router only picks the **next stop**, and takes 1 off the **TTL**.\n- Routes are typed by hand or learned automatically (OSPF, BGP).',
      deeper:
        '- Hosts send off-subnet traffic to their **default gateway**.\n- Routers look up the destination in a **routing table** and pick the **longest-prefix match**.\n- `0.0.0.0/0` is the **default route**, used when nothing more specific matches.\n- Forwarding is **hop by hop**; each hop decrements **TTL**.\n- Routes are connected, static, or learned dynamically (OSPF inside, BGP between networks).\n\nTry it: `ip route get 8.8.8.8` (Linux) shows which route your machine would use.',
      scene: { active: ['pc', 'r1', 'r2', 'r3', 'r4', 'srv', 'net'] },
    },
  ],
  devNotes: [
    '`ip route get <ip>` (Linux) or `Find-NetRoute -RemoteIPAddress <ip>` (PowerShell) tells you exactly which route and interface a connection will use.',
    'VPN clients often install more specific routes (or a new default). If “the VPN broke my internet”, compare `ip route` / `route print` before and after connecting.',
    'Cloud route tables (AWS VPC, Azure UDR) follow the same longest-prefix rule. A `0.0.0.0/0` to an Internet gateway makes a subnet “public”.',
    'Docker and Kubernetes add routes for bridge and pod networks. An overlapping office range can make an internal service unreachable only on your machine.',
  ],
  interview: [
    {
      q: 'Explain longest-prefix match with an example.',
      a: 'When several routes match a destination, the router chooses the one with the longest prefix (most specific). With `10.0.0.0/8 → A`, `10.1.0.0/16 → B` and `0.0.0.0/0 → C`, a packet to `10.1.5.5` goes to **B**, a packet to `10.9.9.9` goes to **A**, and `8.8.8.8` goes to **C**. Hardware routers implement this with tries or TCAM at line rate.',
    },
    {
      q: 'What is the difference between routing and forwarding?',
      a: '**Routing** is the control-plane process of building the routing table: running OSPF or BGP, computing best paths and installing routes. **Forwarding** is the data-plane action applied to each packet: look up the destination (longest-prefix match), decrement TTL, pick the outgoing interface and next-hop MAC, and send. Routing happens occasionally; forwarding happens millions of times per second.',
    },
    {
      q: 'What does TTL protect against, and what happens when it reaches zero?',
      a: 'TTL stops packets from circulating forever in a routing loop. Each router decrements it by one; when it hits zero the router discards the packet and usually sends an ICMP **Time Exceeded** message to the source. Traceroute relies on exactly this behaviour to discover each hop.',
    },
  ],
  pitfalls: [
    'Thinking the sender chooses the whole path. Each router independently picks only the next hop, so the return path can be completely different (asymmetric routing).',
    'Assuming the route with the lowest metric wins outright. Prefix length is compared first; metric only breaks ties between equally specific routes.',
    'Believing IP addresses change at each hop. The MAC addresses in the frame change at every hop; the source and destination IPs stay the same (unless NAT is involved).',
  ],
};

/* ───────────────────────── Lesson 4: NAT (topology with NAT table) ───────────────────────── */
const natTableBase = {
  title: 'NAT table (public 203.0.113.7)',
  cols: ['Inside (private)', 'Outside port', 'Remote'],
  corner: 'tl' as const,
};

const nat: Lesson = {
  id: 'nat',
  title: 'NAT: Sharing One Public IP',
  minutes: 12,
  level: 'Intermediate',
  summary: 'Your whole home shares one public address. NAT is the clever note-taking trick that makes this work.',
  bigIdea: 'NAT is like a doorman in an apartment building with one street address: he sends out everyone’s letters, writes down who sent what, and hands each reply to the right apartment.',
  learn: [
    'Why NAT exists: there aren’t enough IPv4 addresses',
    'How the router swaps addresses and port numbers on the way out',
    'How replies find their way back home',
    'Port forwarding: letting outside visitors in on purpose',
    'Why NAT makes direct device-to-device chats hard, and what CGNAT is',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 90, y: 240, label: 'Laptop', sub: '192.168.1.20', info: 'Private address. Invisible to the Internet.' },
      { id: 'phone', kind: 'phone', x: 90, y: 370, label: 'Phone', sub: '192.168.1.21', info: 'Another private device sharing the same public IP.' },
      { id: 'rtr', kind: 'router', x: 250, y: 300, label: 'Home router', sub: 'WAN 203.0.113.7', info: 'Does NAT: LAN side 192.168.1.1, WAN side 203.0.113.7 (the only public address you own).' },
      { id: 'isp', kind: 'isp', x: 410, y: 300, label: 'ISP', info: 'Your Internet provider. In the CGNAT step it runs a second, huge NAT.' },
      { id: 'net', kind: 'cloud', x: 560, y: 250, label: 'Internet' },
      { id: 'srv', kind: 'server', x: 710, y: 340, label: 'Web server', sub: '93.184.216.34', info: 'Only ever sees 203.0.113.7 as the client address.' },
      { id: 'friend', kind: 'laptop', x: 710, y: 150, label: 'Friend', sub: '198.51.100.50', info: 'Wants to connect in to your laptop, e.g. to join a game server.' },
    ],
    links: [
      { from: 'pc', to: 'rtr' },
      { from: 'phone', to: 'rtr' },
      { from: 'rtr', to: 'isp' },
      { from: 'isp', to: 'net' },
      { from: 'net', to: 'srv' },
      { from: 'net', to: 'friend' },
    ],
  },
  steps: [
    {
      label: 'Shortage',
      tag: 'problem',
      title: '4.3 billion addresses isn’t enough',
      body: 'IPv4 has about 4.3 billion addresses. That sounds like loads, but there are far more phones, laptops, TVs and gadgets than that. The free addresses ran out back in **2011**. Today a single address can cost around $30–50! Your home might have ten devices online, but your **ISP** (Internet company) gave you just **one** public address. How do they share it?',
      analogy: 'Imagine an apartment building with ten families but only one street address. Everyone’s mail has to share it somehow.',
      deeper:
        'IPv4 has about 4.3 billion addresses, and many are reserved. There are far more phones, laptops, TVs and sensors than that. IANA handed out its last free blocks in **2011**, and the regional registries have since run dry too. Today a single IPv4 address sells for around $30–50.\n\nYet your home has ten devices online at once and your ISP gave you exactly **one** public address. How do they all share it?',
      scene: {
        hide: ['friend'],
        active: ['rtr'],
        notes: [{ at: 'rtr', text: '10 devices,\n1 public IP', pos: 'top' }],
        zones: [{ label: 'Private LAN 192.168.1.0/24', x: 30, y: 180, w: 290, h: 245, tone: 'ok' }],
      },
    },
    {
      label: 'Private',
      tag: 'concept',
      title: 'Private addresses can’t go outside',
      body: 'Your laptop uses `192.168.1.20`. That’s a **private** address, and thousands of other homes use the very same one. If a message left your home with that “from” address, Internet routers would throw it away. And even if it arrived, the reply wouldn’t know which home to go back to. Something at the edge must swap it for a public address.',
      analogy: 'It’s like writing “From: Apartment 20” with no street. The reply has no idea which building to come back to.',
      deeper:
        'Your laptop uses `192.168.1.20`, an RFC 1918 address that thousands of other homes use too. If a packet left your house with that as its source, Internet routers would drop it, and even if it arrived, the server’s reply to `192.168.1.20` would have no route back.\n\nSomething at the edge must swap the private source for a public one.',
      scene: {
        hide: ['friend'],
        dim: ['srv'],
        packets: [{ path: ['pc', 'rtr', 'isp'], label: 'src 192.168.1.20', tone: 'bad', lost: true }],
        notes: [{ at: 'isp', text: 'Private source?\nDropped.', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'SNAT',
      tag: 'technique',
      title: 'Swapping the “from” address on the way out',
      body: 'Your router does **source NAT**. As a message leaves, the router swaps the “from” address `192.168.1.20` for its own public address, `203.0.113.7`. It also writes a line in its **translation table** (a notebook of who sent what). The server only ever sees `203.0.113.7`. Your laptop’s private address never leaves the house.',
      analogy: 'It’s like the doorman crossing out “Apartment 20” and writing the building’s street address instead. He jots down who sent it in his notebook.',
      deeper:
        'The router performs **source NAT**: as the packet leaves, it replaces the source address `192.168.1.20` with its own public address `203.0.113.7`, recomputes the checksums and writes a line into its **translation table**.\n\nThe server only ever sees `203.0.113.7`. Your laptop’s private address never leaves the house.',
      scene: {
        hide: ['friend'],
        active: ['rtr'],
        packets: [
          { path: ['pc', 'rtr'], label: '192.168.1.20:51000', tone: 'req' },
          { path: ['rtr', 'isp', 'net', 'srv'], label: '203.0.113.7:51000', tone: 'ok', delay: 1.1 },
        ],
        tables: [{ ...natTableBase, rows: [['192.168.1.20:51000', '51000', '93.184.216.34:443']], hi: [0] }],
      },
    },
    {
      label: 'PAT',
      tag: 'technique',
      title: 'Ticket numbers make sharing work',
      body: 'What if the phone also uses port `51000` to the same server? From outside, the two would look the same. So the router also changes the **port** (a number that tells messages apart), here to `40001`. This is called **PAT**. With about 64,000 port numbers per address, one public address can carry tens of thousands of chats at once.',
      analogy: 'It’s like the doorman giving each outgoing letter its own ticket number, so he knows exactly whose reply is whose.',
      deeper:
        'What if the phone also picks source port `51000` for the same server? Two flows would look identical from outside. So home routers do **PAT** (port address translation, also called NAT overload): they also rewrite the **source port** when needed, here to `40001`.\n\nWith about 64,000 ports per public IP, one address can carry tens of thousands of simultaneous flows.',
      callout: { kind: 'key', text: 'When people say “NAT” at home, they almost always mean PAT: many devices sharing one public address, told apart by port numbers.' },
      scene: {
        hide: ['friend'],
        active: ['rtr', 'phone'],
        packets: [
          { path: ['phone', 'rtr'], label: '192.168.1.21:51000', tone: 'req' },
          { path: ['rtr', 'isp', 'net', 'srv'], label: '203.0.113.7:40001', tone: 'ok', delay: 1.1 },
        ],
        tables: [
          {
            ...natTableBase,
            rows: [
              ['192.168.1.20:51000', '51000', '93.184.216.34:443'],
              ['192.168.1.21:51000', '40001', '93.184.216.34:443'],
            ],
            hi: [1],
          },
        ],
      },
    },
    {
      label: 'Reply',
      tag: 'example',
      title: 'The reply finds its way home',
      body: 'The server answers to `203.0.113.7:40001`. The router checks port `40001` in its notebook. It finds `192.168.1.21:51000`, the phone. So it swaps the “to” address back and delivers the reply to the phone. The server and the phone never know any swapping happened. The notebook is the only thing linking the two sides.',
      analogy: 'A reply arrives with ticket 40001. The doorman checks his notebook, sees “Apartment 21”, and carries it upstairs.',
      deeper:
        'The server answers to `203.0.113.7:40001`. The router looks up port `40001` in its table, finds `192.168.1.21:51000`, rewrites the **destination** back and delivers the packet to the phone.\n\nNeither the server nor the phone ever knows translation happened. The table is the only memory that ties the two sides together.',
      scene: {
        hide: ['friend'],
        active: ['phone', 'rtr'],
        packets: [
          { path: ['srv', 'net', 'isp', 'rtr'], label: 'dst 203.0.113.7:40001', tone: 'res' },
          { path: ['rtr', 'phone'], label: 'dst 192.168.1.21:51000', tone: 'res', delay: 3.3 },
        ],
        tables: [
          {
            ...natTableBase,
            rows: [
              ['192.168.1.20:51000', '51000', '93.184.216.34:443'],
              ['192.168.1.21:51000', '40001', '93.184.216.34:443'],
            ],
            hi: [1],
          },
        ],
      },
    },
    {
      label: 'Inbound',
      tag: 'concept',
      title: 'Surprise visitors get turned away',
      body: 'Notebook lines are only made when someone **inside sends first**. They are rubbed out after a quiet while, from about 30 seconds to a few hours. If your friend sends a message out of the blue, there’s no line for it. So the router throws it away. This works a bit like a guard at the door. But it’s a side effect, not real security.',
      analogy: 'Imagine a visitor asking for “ticket 25565” when nobody ordered anything. The doorman has no note, so he says no.',
      deeper:
        'Entries are created only by **outgoing** traffic and expire after inactivity: often 30–120 seconds for UDP and minutes to hours for TCP. If your friend sends a packet to `203.0.113.7:25565` out of the blue, there is no entry for that port, so the router drops it.\n\nThis makes NAT act like a crude inbound firewall. That is a side effect, not a security feature you should rely on.',
      callout: { kind: 'warn', text: 'Quiet connections through NAT can break without warning when the notebook line is rubbed out. Apps that stay connected a long time need to send small “still here” messages.' },
      scene: {
        active: ['friend'],
        packets: [{ path: ['friend', 'net', 'isp', 'rtr'], label: 'dst :25565', tone: 'bad', lost: true }],
        notes: [{ at: 'rtr', text: 'No mapping for\n:25565. Dropped.', tone: 'bad', pos: 'bottom' }],
      },
    },
    {
      label: 'Forwarding',
      tag: 'technique',
      title: 'Port forwarding: letting visitors in on purpose',
      body: 'Want to run a game server at home? You add a **fixed rule** to the router: *anything arriving on port 25565 goes to 192.168.1.20*. This is **port forwarding**. Now your friend’s message matches the rule, the router swaps the address, and your laptop gets it. Tip: tell the router to always give that laptop the same address, or the rule breaks.',
      analogy: 'It’s like telling the doorman: “Any package for the game club goes straight to Apartment 20.”',
      deeper:
        'To host something at home (a game server, a camera), you add a **static mapping** on the router: *anything arriving on public port 25565 goes to 192.168.1.20:25565*. This is **destination NAT**, also called port forwarding.\n\nNow the friend’s packet matches a rule, the router rewrites the destination and the laptop receives it. Give that laptop a DHCP reservation, or the rule breaks when its address changes.',
      scene: {
        active: ['pc', 'friend'],
        packets: [
          { path: ['friend', 'net', 'isp', 'rtr'], label: 'dst 203.0.113.7:25565', tone: 'req' },
          { path: ['rtr', 'pc'], label: 'dst 192.168.1.20:25565', tone: 'ok', delay: 3.3 },
        ],
        tables: [
          {
            title: 'Port forwarding rules',
            cols: ['Public port', 'Forward to'],
            rows: [['25565/tcp', '192.168.1.20:25565']],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Traversal',
      tag: 'tradeoff',
      title: 'NAT makes direct chats tricky',
      body: 'NAT expects the inside to always call out first. But video calls and games often want two devices, **both behind NAT**, to talk directly. Neither can accept surprise visitors! Some tricks help:\n\n- **STUN**: ask a server “what address do you see me as?”\n- **hole punching**: both sides send at the same time\n- **TURN**: pass everything through a helper server',
      analogy: 'Imagine two buildings with strict doormen. If both friends send a letter at the same moment, each doorman expects a reply and lets it in.',
      deeper:
        'NAT assumes the inside always calls out. Video calls, multiplayer games and file sharing want two devices **both behind NAT** to talk directly, and neither can accept inbound packets.\n\nThe workarounds:\n- **STUN**: ask a public server “what IP:port do you see me as?”\n- **hole punching**: both sides send at the same time so each NAT creates an entry\n- **TURN**: relay everything through a server when nothing else works\n- **UPnP / Port Control Protocol**: the app asks the router to open a port\n\nWebRTC uses all of these through ICE.',
      scene: {
        active: ['pc', 'friend'],
        hot: ['pc-rtr', 'rtr-isp', 'isp-net', 'net-friend'],
        packets: [
          { path: ['pc', 'rtr', 'isp', 'net', 'friend'], label: 'punch →', tone: 'ctrl' },
          { path: ['friend', 'net', 'isp', 'rtr', 'pc'], label: '← punch', tone: 'ctrl', delay: 0.4 },
        ],
      },
    },
    {
      label: 'CGNAT',
      tag: 'concept',
      title: 'CGNAT: a doorman for the doormen',
      body: 'Some Internet companies, especially phone networks, don’t even give your home one public address. Your router gets a shared one like `100.64.12.7`. Then the company runs a giant **CGNAT** that shares one public address among hundreds of homes. That means two layers of NAT. Port forwarding stops working. And if one neighbour misbehaves, websites may block everyone sharing that address.',
      analogy: 'It’s like a whole street of buildings sharing one big doorman at the end of the road, on top of each building’s own doorman.',
      deeper:
        'Many ISPs, especially mobile carriers, don’t even give you one public address any more. Your router gets something like `100.64.12.7` from the shared `100.64.0.0/10` block (RFC 6598), and the ISP runs a giant **carrier-grade NAT** that shares one public IP among hundreds or thousands of customers.\n\nResult: double NAT, no port forwarding, and one abusive neighbour can get the shared IP rate-limited or blocked.',
      scene: {
        hide: ['friend'],
        active: ['isp'],
        packets: [
          { path: ['pc', 'rtr'], label: '192.168.1.20', tone: 'req' },
          { path: ['rtr', 'isp'], label: '100.64.12.7', tone: 'data', delay: 1.1 },
          { path: ['isp', 'net', 'srv'], label: '198.51.100.9', tone: 'ok', delay: 2.2 },
        ],
        notes: [{ at: 'isp', text: 'CGNAT: 1 public IP\nfor ~1000 homes', tone: 'data', pos: 'bottom' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- NAT exists because IPv4 addresses ran out.\n- On the way out, the router swaps your private address and port for its public one, and writes it down.\n- Replies are swapped back using that notebook.\n- Surprise visitors are turned away, unless you set up **port forwarding**.\n- Direct chats need tricks like STUN; **CGNAT** adds a second layer.',
      deeper:
        '- NAT exists because IPv4 ran out; private ranges hide behind a public IP.\n- **SNAT/PAT** rewrites source IP and port on the way out and records the mapping.\n- Replies are translated back using the table; unsolicited inbound traffic is dropped.\n- **Port forwarding (DNAT)** adds static inbound rules.\n- P2P needs STUN, hole punching or TURN; **CGNAT** stacks a second NAT at the ISP.\n\nTry it: compare `ipconfig` with `curl ifconfig.me`.',
      scene: { hide: ['friend'], active: ['pc', 'phone', 'rtr', 'isp', 'srv'] },
    },
  ],
  devNotes: [
    'Many users can share one public IP (offices, CGNAT, mobile). Rate-limiting or banning by IP alone can lock out thousands of innocent users.',
    'In the cloud, private subnets reach the Internet through a **NAT gateway** that has its own port limits per destination. High-fan-out services can hit `ErrorPortAllocation`-style exhaustion.',
    'Send keep-alives (TCP keep-alive, WebSocket pings every 20–30 s) so idle connections survive NAT timeouts.',
    'Never put real IPs or ports in protocol payloads that must cross NAT. That is why FTP and SIP need special “helper” modules (ALGs) in routers.',
  ],
  interview: [
    {
      q: 'How does PAT let many devices share a single public IP?',
      a: 'On egress, the router rewrites the private source IP to its public IP and, if necessary, the source port to a unique free port, recording `(private IP:port, remote) ↔ public port` in a translation table. Return traffic to that public port is looked up and rewritten back to the private destination. The port number is what distinguishes the flows.',
    },
    {
      q: 'Is NAT a security feature?',
      a: 'Not by design. NAT drops unsolicited inbound packets only because no mapping exists, which looks like a stateful firewall. But port forwarding, UPnP, hole punching and IPv6 (which has no NAT) all bypass it. Real protection comes from an explicit stateful firewall with a default-deny inbound policy.',
    },
    {
      q: 'Two peers are both behind NAT. How can they establish a direct connection?',
      a: 'Each peer asks a STUN server for its public IP:port, then they swap those candidates through a signalling server. Both send packets to each other at the same time, so each NAT creates an outbound mapping that lets the other side’s packets in (hole punching). If the NATs are symmetric and this fails, traffic is relayed through a TURN server. WebRTC automates this with ICE.',
    },
  ],
  pitfalls: [
    'Thinking the server sees your laptop’s private IP. It only sees the NAT’s public address and port.',
    'Expecting port forwarding to work behind CGNAT. The ISP’s NAT has no rule for you; you need IPv6, a tunnel or a relay service.',
    'Treating NAT as a firewall and skipping real firewall rules, especially once IPv6 gives every device a global address.',
  ],
};

/* ───────────────────────── Lesson 5: IPv6 (topology) ───────────────────────── */
const ipv6: Lesson = {
  id: 'ipv6',
  title: 'IPv6',
  minutes: 13,
  level: 'Intermediate',
  summary: 'IPv6 fixes the address shortage for good with much longer addresses, and tidies up a lot of old IPv4 mess along the way.',
  bigIdea: 'IPv6 is like moving to a brand-new city so huge that every house, toy and pebble can have its own address, so nobody has to share a doorman any more.',
  learn: [
    'How the long IPv6 addresses are written and shortened',
    'Why every home gets loads of addresses, so NAT isn’t needed',
    'The fe80:: addresses and how devices set themselves up',
    'How IPv6 finds neighbours without ARP',
    'How IPv4 and IPv6 run side by side',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 100, y: 250, label: 'Laptop', sub: '2001:db8:1:2::a1', info: 'Has a link-local fe80:: address and a global address built with SLAAC.' },
      { id: 'phone', kind: 'phone', x: 100, y: 370, label: 'Phone', sub: '2001:db8:1:2::b7', info: 'Another device on the same /64. Globally addressable, no NAT.' },
      { id: 'rtr', kind: 'router', x: 290, y: 310, label: 'Router', sub: 'fe80::1', info: 'Sends Router Advertisements announcing the prefix 2001:db8:1:2::/64.' },
      { id: 'net', kind: 'cloud', x: 480, y: 310, label: 'Internet', info: 'The dual-stack Internet: IPv4 and IPv6 run side by side.' },
      { id: 'srv', kind: 'server', x: 690, y: 330, label: 'Dual-stack site', sub: '2001:db8:beef::10', info: 'Has both an AAAA (IPv6) and an A (IPv4) record.' },
      { id: 'old', kind: 'server', x: 690, y: 160, label: 'Legacy site', sub: '198.51.100.20', info: 'Only reachable over IPv4.' },
    ],
    links: [
      { from: 'pc', to: 'rtr' },
      { from: 'phone', to: 'rtr' },
      { from: 'rtr', to: 'net' },
      { from: 'net', to: 'srv' },
      { from: 'net', to: 'old' },
    ],
  },
  steps: [
    {
      label: 'Why v6',
      tag: 'problem',
      title: 'Fixing the shortage for good',
      body: 'NAT stretched IPv4, but it caused problems: direct chats break and addresses get shared. **IPv6** fixes the real cause with much longer addresses: **128 bits** instead of 32. That makes about 340 undecillion addresses (a 3 with 38 digits after it)! That’s enough to give every grain of sand on Earth trillions each. About half of Google’s visitors now use IPv6.',
      analogy: 'Instead of making families share one address, it’s like building a new city with more house numbers than there are grains of sand.',
      deeper:
        'NAT and CGNAT stretched IPv4, but at a cost: broken peer-to-peer, shared IPs and huge state tables at ISPs. **IPv6** fixes the root cause with **128-bit** addresses.\n\n2¹²⁸ is about **3.4 × 10³⁸** addresses, enough to give every grain of sand on Earth trillions of them. In 2026 around half of Google’s users reach it over IPv6, and most mobile networks are IPv6-first.',
      scene: {
        hide: ['old'],
        active: ['pc', 'phone', 'srv'],
        notes: [{ at: 'net', text: '2¹²⁸ ≈ 3.4 × 10³⁸\naddresses', tone: 'ok', pos: 'top' }],
      },
    },
    {
      label: 'Notation',
      tag: 'concept',
      title: 'Eight groups of hex',
      body: 'An IPv6 address is **8 groups of 4 characters**, with colons between them:\n\n`2001:0db8:0000:0000:0000:ff00:0042:8329`\n\nThe characters are **hex** (a way of counting that uses 0–9 and a–f). Hex keeps such a long number short enough to read. Addresses starting `2001:db8` are kept just for examples, which is why you see them everywhere.',
      analogy: 'It’s like a very long postcode, split into eight chunks so your eyes don’t get lost.',
      deeper:
        'An IPv6 address is written as **8 groups of 4 hex digits** (16 bits each), separated by colons:\n\n`2001:0db8:0000:0000:0000:ff00:0042:8329`\n\nHex is used because 128 bits in decimal would be unreadable. `2001:db8::/32` is reserved for documentation, like `203.0.113.0/24` in IPv4, which is why you see it in every example.',
      scene: {
        hide: ['old'],
        active: ['pc'],
        tables: [
          {
            title: 'One address, 8 × 16 bits',
            cols: ['Groups', 'Value'],
            rows: [
              ['1–2', '2001:0db8'],
              ['3–5', '0000:0000:0000'],
              ['6–8', 'ff00:0042:8329'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Compress',
      tag: 'technique',
      title: 'Two rules to shorten it',
      body: 'Long addresses can be shortened with two rules:\n\n1. **Drop zeros at the front** of each group: `0db8` becomes `db8`, and `0000` becomes `0`.\n2. Swap **one** run of all-zero groups for `::`. Only once!\n\nSo `2001:0db8:0000:0000:0000:ff00:0042:8329` becomes `2001:db8::ff00:42:8329`. Much easier!',
      analogy: 'It’s like writing “Room 7” instead of “Room 0007”, and “…” for a long boring stretch of zeros.',
      deeper:
        '1. **Drop leading zeros** in each group: `0db8` → `db8`, `0042` → `42`, `0000` → `0`.\n2. Replace **one** run of consecutive all-zero groups with `::`. Only once, otherwise the address would be ambiguous.\n\nSo `2001:0db8:0000:0000:0000:ff00:0042:8329` becomes `2001:db8::ff00:42:8329`. RFC 5952 adds: use lowercase, and compress the **longest** zero run.',
      callout: { kind: 'warn', text: '`2001:db8::1::5` is not allowed. With two `::` you can’t tell how many zero groups each one hides.' },
      scene: {
        hide: ['old'],
        active: ['pc'],
        tables: [
          {
            title: 'Compression examples',
            cols: ['Full', 'Short'],
            rows: [
              ['2001:0db8:0:0:0:ff00:42:8329', '2001:db8::ff00:42:8329'],
              ['0000:…:0000:0001', '::1 (loopback)'],
              ['fe80:0:0:0:1c2a:3bff:fe4d:9e01', 'fe80::1c2a:3bff:fe4d:9e01'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Prefixes',
      tag: 'concept',
      title: 'Huge subnets, and no NAT',
      body: 'IPv6 still uses the slash idea. Usually the first **64 bits** name the network, and the last 64 name the device. Your ISP gives your home a /56 or /48, which is room for hundreds or thousands of networks. So every device gets its **own** worldwide address. No NAT is needed! A **firewall** (a guard that blocks unwanted visitors) on your router keeps you safe.',
      analogy: 'Every apartment now has its own street address, so no doorman is needed to swap addresses. You still keep a lock on the front door.',
      deeper:
        'IPv6 uses CIDR too. A typical split is **64 bits of network prefix + 64 bits of interface ID**. Your ISP delegates a **/56 or /48** to your home (256 or 65,536 subnets), and each LAN gets a **/64**.\n\nWith that much space, every device gets a **globally unique** address. No NAT, no port forwarding, and peer-to-peer just works. Security comes from the router’s stateful firewall blocking unsolicited inbound traffic.',
      callout: { kind: 'key', text: 'In IPv6, “has an address” and “is allowed in” are separate things. The firewall does the guarding that NAT used to do by accident.' },
      scene: {
        hide: ['old'],
        active: ['pc', 'phone'],
        zones: [{ label: '2001:db8:1:2::/64', x: 40, y: 195, w: 330, h: 235, tone: 'ok' }],
        packets: [{ path: ['srv', 'net', 'rtr', 'pc'], label: 'dst 2001:db8:1:2::a1', tone: 'res' }],
      },
    },
    {
      label: 'Link-local',
      tag: 'concept',
      title: 'fe80:: addresses: for neighbours only',
      body: 'Every IPv6 device automatically gives itself a **link-local** address starting with `fe80::`. It needs no router and no setup. But it only works on that one local network, and it is never sent further. IPv6 uses it a lot. Your router often shows up as `fe80::1`. Since every connection has one, you must say which: `ping fe80::1%eth0`.',
      analogy: 'It’s like a nickname that only works in your own house. Your family knows it, but the post office doesn’t.',
      deeper:
        'Every IPv6 interface automatically gets a **link-local** address in `fe80::/10` before anything else, with no DHCP and no router needed. It is only valid on that one link and is never routed.\n\nIPv6 relies on it heavily: router advertisements come from the router’s link-local address, and your default gateway is usually shown as `fe80::1`. Because every interface has one, you must say which link: `ping fe80::1%eth0`.',
      scene: {
        hide: ['old'],
        active: ['rtr'],
        hot: ['pc-rtr', 'phone-rtr'],
        notes: [{ at: 'rtr', text: 'fe80::1\nnever leaves this link', pos: 'top' }],
      },
    },
    {
      label: 'SLAAC',
      tag: 'technique',
      title: 'Devices set themselves up',
      body: 'When your laptop joins, it asks: “Any routers here?” This is a **Router Solicitation**. The router answers with a **Router Advertisement**, saying: “Your network is `2001:db8:1:2::/64`, and I’m your way out.” The laptop then makes up its own device part, often a random number for privacy. It checks no one else has it, and it’s online. This is **SLAAC**.',
      analogy: 'It’s like moving into a new street. A sign tells you the street name, you pick your own house number, and you check none of your neighbours already have it.',
      deeper:
        'The laptop multicasts a **Router Solicitation** (RS) to `ff02::2` (all routers). The router replies with a **Router Advertisement** (RA) containing the prefix `2001:db8:1:2::/64` and itself as the gateway.\n\nThe laptop then builds its own interface ID, nowadays a random or stable-privacy value rather than one derived from the MAC, runs **duplicate address detection** (DAD), and is online. No DHCP server required, though DHCPv6 still exists for managed networks.',
      scene: {
        hide: ['old'],
        active: ['pc', 'rtr'],
        packets: [
          { path: ['pc', 'rtr'], label: 'RS → ff02::2', tone: 'ctrl' },
          { path: ['rtr', 'pc'], label: 'RA prefix /64', tone: 'ok', delay: 1.3 },
        ],
      },
    },
    {
      label: 'ND',
      tag: 'technique',
      title: 'Finding neighbours without ARP',
      body: 'IPv6 has **no ARP** and no shouting to everyone. To find a neighbour’s MAC address, a device sends a **Neighbor Solicitation** to a small group, picked from the last part of the address it wants. Only the owner and a few others even look. The owner answers with its MAC. All these helpers together are called **Neighbor Discovery**.',
      analogy: 'Instead of shouting down the whole street, it’s like knocking only on the doors whose numbers end the same way.',
      deeper:
        'IPv6 has **no ARP and no broadcast**. To find a neighbour’s MAC, a host sends an ICMPv6 **Neighbor Solicitation** to a *solicited-node multicast* address (`ff02::1:ff` plus the last 24 bits of the target). Only the owner, and the few hosts that share those bits, even look at it. The owner answers with a **Neighbor Advertisement** carrying its MAC.\n\nRS, RA, DAD and neighbour lookup together are the **Neighbor Discovery Protocol**.',
      callout: { kind: 'warn', text: 'IPv6 needs ICMPv6 messages to work. Blocking all of them breaks finding neighbours, setting up addresses and sizing messages.' },
      scene: {
        hide: ['old'],
        active: ['pc', 'rtr'],
        packets: [
          { path: ['pc', 'rtr'], label: 'Neighbor Solicit', tone: 'req' },
          { path: ['rtr', 'pc'], label: 'Neighbor Advert (MAC)', tone: 'res', delay: 1.3 },
        ],
      },
    },
    {
      label: 'Header',
      tag: 'concept',
      title: 'A simpler label on every message',
      body: 'Every IPv6 message has a label of exactly **40 bytes**, with just 8 parts. That makes it quick for routers to read. **Hop Limit** does the TTL’s job (counting stops). There’s **no check number** for routers to redo. Routers also **never chop** big messages. If one is too big, they just say “too big!” and the sender makes smaller ones.',
      analogy: 'It’s like a neat, printed shipping label with fewer boxes to fill in, so every post office can read it at a glance.',
      deeper:
        'The IPv6 header is a fixed **40 bytes** with just 8 fields, so routers can process it quickly:\n\n- **Hop Limit** replaces TTL (same idea).\n- **No header checksum**: links and TCP/UDP already check, so routers needn’t recompute it every hop.\n- **No fragmentation by routers**: only the sender fragments, and routers reply “Packet Too Big”.\n- Options move into optional **extension headers**.\n- A new **Flow Label** marks packets of the same flow.',
      scene: {
        hide: ['old'],
        active: ['rtr'],
        tables: [
          {
            title: 'IPv4 vs IPv6 header',
            cols: ['', 'IPv4', 'IPv6'],
            rows: [
              ['Size', '20–60 B', '40 B fixed'],
              ['Hop count', 'TTL', 'Hop Limit'],
              ['Checksum', 'yes', 'none'],
              ['Router frag.', 'yes', 'no'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Dual stack',
      tag: 'tradeoff',
      title: 'Using both at once',
      body: 'The Internet can’t switch overnight. So most networks run **dual stack**: every device has both an IPv4 and an IPv6 address. When you look up a website, **DNS** (the Internet’s phone book) can give back both kinds. Your device tries IPv6 first. If that’s slow, it also tries IPv4 a moment later. This trick is called **Happy Eyeballs**.',
      analogy: 'It’s like having both an old and a new address while you move house. Friends try the new one first, and the old one still works.',
      deeper:
        'The Internet can’t switch overnight, so most networks run **dual stack**: every host has both an IPv4 and an IPv6 address. DNS returns an **AAAA** record (IPv6) and an **A** record (IPv4).\n\nClients use **Happy Eyeballs** (RFC 8305): try IPv6 first and start IPv4 in parallel about 250 ms later if IPv6 stalls. The dual-stack site is reached over IPv6; the legacy site falls back to IPv4. IPv6-only networks reach IPv4 sites via NAT64.',
      scene: {
        active: ['srv', 'old'],
        packets: [
          { path: ['pc', 'rtr', 'net', 'srv'], label: 'IPv6 (AAAA)', tone: 'ok' },
          { path: ['pc', 'rtr', 'net', 'old'], label: 'IPv4 (A)', tone: 'data', delay: 0.6 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- IPv6 addresses are **128 bits**: 8 groups of hex.\n- Drop front zeros, and use `::` only once.\n- Every device gets its own worldwide address, so use a firewall, not NAT.\n- `fe80::` addresses work only nearby; **SLAAC** lets devices set themselves up.\n- **Neighbor Discovery** replaces ARP.\n- **Dual stack** runs IPv4 and IPv6 side by side.',
      deeper:
        '- **128-bit** addresses, 8 hex groups; drop leading zeros and use `::` once.\n- LANs are **/64**; homes get a /56 or /48. Every device is globally addressable, with no NAT, so use a firewall.\n- `fe80::` **link-local** exists on every interface; **SLAAC** builds a global address from the RA.\n- **Neighbor Discovery** (ICMPv6 multicast) replaces ARP.\n- 40-byte header, Hop Limit, no checksum; **dual stack** + Happy Eyeballs for the transition.\n\nTry it: `ping -6 google.com` and `ip -6 addr`.',
      scene: { active: ['pc', 'phone', 'rtr', 'srv', 'old'] },
    },
  ],
  devNotes: [
    'Listen on both stacks: bind to `::` (often dual-stack by default on Linux) or explicitly to `0.0.0.0` and `::`. Test with `curl -6` and `curl -4`.',
    'Put IPv6 literals in brackets in URLs and config: `http://[2001:db8::10]:8080/`. Code that splits `host:port` on the first colon breaks.',
    'Store and compare addresses in canonical form (`ipaddress.ip_address(x).compressed`) so `2001:DB8:0::1` and `2001:db8::1` are equal.',
    'Allow ICMPv6 types for Neighbor Discovery and Packet Too Big in firewall and security-group rules, or IPv6 will fail in confusing ways.',
  ],
  interview: [
    {
      q: 'Compress 2001:0db8:0000:0000:0000:0000:0000:0001 and explain the rules.',
      a: 'Drop the leading zeros in each group (`0db8` → `db8`, `0001` → `1`) and replace the single longest run of all-zero groups with `::`, which gives **`2001:db8::1`**. `::` may appear only once, because two would make the number of hidden groups ambiguous. RFC 5952 also says to use lowercase hex.',
    },
    {
      q: 'How does a host get an IPv6 address without DHCP?',
      a: 'Through **SLAAC**. The host creates a link-local `fe80::` address, sends a Router Solicitation, and receives a Router Advertisement containing the /64 prefix and the default router. It appends its own 64-bit interface ID (random or stable-privacy), verifies uniqueness with Duplicate Address Detection, and starts using the address. DNS servers can also be announced in the RA.',
    },
    {
      q: 'What replaced ARP in IPv6, and why is it better?',
      a: '**Neighbor Discovery** using ICMPv6. A Neighbor Solicitation is sent to the target’s solicited-node multicast group, so only a handful of hosts process it instead of every host on the LAN as with ARP broadcast. The target replies with a Neighbor Advertisement. ND also handles router discovery, redirects and duplicate address detection, and can be secured with SEND or RA Guard.',
    },
  ],
  pitfalls: [
    'Thinking IPv6 without NAT means everything is exposed. Every sane router runs a stateful firewall that blocks unsolicited inbound connections.',
    'Blocking all ICMPv6 “for security”. This breaks Neighbor Discovery, SLAAC and path MTU discovery.',
    'Using `::` twice, or writing IPv6 in URLs without brackets.',
    'Assuming an app works over IPv6 because the OS does. Hard-coded IPv4 parsing and `AF_INET`-only sockets are common.',
  ],
};

/* ───────────────────────── Lesson 6: ICMP, ping & traceroute (topology) ───────────────────────── */
const icmpPingTraceroute: Lesson = {
  id: 'icmp-ping-traceroute',
  title: 'ICMP, Ping & Traceroute',
  minutes: 12,
  level: 'Intermediate',
  summary: 'IP has no way to complain when things go wrong. ICMP does, and ping and traceroute turn those complaints into handy tools.',
  bigIdea: 'ICMP is like the post office’s “return to sender” notes: they tell you a letter couldn’t be delivered, or where it got stuck on the way.',
  learn: [
    'What ICMP is and its most important messages',
    'How ping checks if a computer is there, and how fast it answers',
    'How traceroute uses the TTL counter to find every stop',
    'How to read traceroute results, including `* * *`',
    'Why messages have a size limit, and why blocking ICMP can break things',
  ],
  metrics: ['RTT', 'Hops'],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'pc', kind: 'laptop', x: 80, y: 300, label: 'Laptop', sub: '192.168.1.20', info: 'Runs ping and traceroute.' },
      { id: 'r1', kind: 'router', x: 220, y: 300, label: 'Home router', sub: '192.168.1.1', info: 'Hop 1. Answers ICMP happily.' },
      { id: 'r2', kind: 'router', x: 360, y: 300, label: 'ISP router', sub: '10.20.0.1', info: 'Hop 2. Configured not to send ICMP Time Exceeded.' },
      { id: 'r3', kind: 'router', x: 500, y: 300, label: 'Backbone', sub: '198.51.100.1', info: 'Hop 3. A transit router on the way to the server.' },
      { id: 'srv', kind: 'server', x: 680, y: 300, label: 'example.com', sub: '93.184.216.34', info: 'The destination, 4 hops away.' },
    ],
    links: [
      { from: 'pc', to: 'r1' },
      { from: 'r1', to: 'r2' },
      { from: 'r2', to: 'r3' },
      { from: 'r3', to: 'srv' },
    ],
  },
  steps: [
    {
      label: 'Silence',
      tag: 'problem',
      title: 'When IP fails, it fails silently',
      body: 'IP does its best, but it makes no promises. If a router doesn’t know the way, or a message’s TTL runs out, the message is simply thrown away. With no warning, your app would just wait and wait. **ICMP** is IP’s messenger. Routers and computers use it to report problems and answer simple tests.',
      analogy: 'Imagine a letter getting lost with no note at all. You’d wait forever. ICMP is the little “sorry, couldn’t deliver” card.',
      deeper:
        'IP is best effort: if a router has no route, or a packet’s TTL runs out, the packet is simply thrown away. Without feedback, your app would just wait and time out with no idea why.\n\n**ICMP** is IP’s messenger. It is carried directly inside IP packets (protocol number 1, no ports) and lets routers and hosts report errors and answer diagnostic probes.',
      scene: {
        active: ['r3'],
        packets: [{ path: ['pc', 'r1', 'r2', 'r3'], label: 'packet', tone: 'req', lost: true }],
        notes: [{ at: 'r3', text: 'Dropped… but why?', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Types',
      tag: 'concept',
      title: 'The ICMP messages you’ll meet',
      body: 'Each ICMP message has a **type**. The main ones are:\n\n- **Echo Request / Echo Reply**: “Are you there?” “Yes!” (this is ping)\n- **Destination Unreachable**: “I can’t get there.”\n- **Time Exceeded**: “This message ran out of stops.”\n- **Redirect**: “There’s a better router to use.”\n\nError notes include the start of the original message, so the sender knows which one failed.',
      analogy: 'Think of a set of postcards the post office can send: “Are you home?”, “Wrong address”, “Took too long”.',
      deeper:
        'Each ICMP message has a **type** and a **code**. The important ones:\n\n- **Echo Request / Echo Reply**: “are you there?” (ping)\n- **Destination Unreachable**: no route to network/host, port closed, or “fragmentation needed”\n- **Time Exceeded**: TTL reached 0 in transit (traceroute)\n- **Redirect**: “use a better gateway”, usually ignored by hosts today\n\nError messages include the start of the original packet, so the sender can match them to the connection that failed.',
      scene: {
        active: ['pc'],
        tables: [
          {
            title: 'ICMP types',
            cols: ['Type', 'Meaning'],
            rows: [
              ['8 / 0', 'Echo Request / Reply'],
              ['3', 'Destination Unreachable'],
              ['3 code 4', 'Fragmentation Needed'],
              ['11', 'Time Exceeded'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Ping',
      tag: 'technique',
      title: 'How ping works',
      body: 'When you type `ping example.com`, your computer sends an **Echo Request** every second. The target sends back an **Echo Reply**. Ping times the round trip:\n\n`64 bytes from 93.184.216.34: ttl=56 time=23.4 ms`\n\nThis shows the computer is there, how fast it answers (**RTT**, the round-trip time), and if any messages got lost.',
      analogy: 'It’s like shouting “Hello!” into a canyon and timing how long the echo takes to come back.',
      deeper:
        '`ping example.com` sends an **Echo Request** every second; the target sends back an **Echo Reply** with the same identifier and sequence number. The tool times the round trip:\n\n`64 bytes from 93.184.216.34: icmp_seq=1 ttl=56 time=23.4 ms`\n\nYou get reachability, **RTT**, jitter (variation) and **packet loss**. The `ttl=56` hints the server started at 64 and is about 8 hops away.',
      callout: { kind: 'tip', text: 'On Linux and Mac, ping keeps going until you press Ctrl+C; use `ping -c 4` to send just 4. Windows sends 4 by itself; `ping -t` keeps going.' },
      scene: {
        active: ['pc', 'srv'],
        packets: [
          { path: ['pc', 'r1', 'r2', 'r3', 'srv'], label: 'Echo Request', tone: 'req' },
          { path: ['srv', 'r3', 'r2', 'r1', 'pc'], label: 'Echo Reply', tone: 'res', delay: 4.4 },
        ],
      },
      metrics: { RTT: '23.4 ms', Hops: '4' },
    },
    {
      label: 'Unreachable',
      tag: 'example',
      title: '“I can’t get there”',
      body: 'Now try to ping `93.184.216.99`, an address the backbone router doesn’t know how to reach. Instead of staying quiet, it sends back **Destination Unreachable**. Ping then shows a message like `Destination Host Unreachable`. If you send to a closed **port** (a numbered door for a program), the computer itself can say **Port Unreachable**: nobody is listening there.',
      analogy: 'It’s like a letter coming back stamped “No such address”, or “Nobody lives here any more”.',
      deeper:
        'Now ping `93.184.216.99`, an address the backbone has no route for. Instead of dropping silently, R3 sends **ICMP Destination Unreachable** back to you, and ping prints `Destination Host Unreachable` or `Destination Net Unreachable`.\n\nA closed UDP port triggers **Port Unreachable** from the host itself. That is how a UDP app can learn nobody is listening.',
      scene: {
        active: ['r3'],
        dim: ['srv'],
        packets: [
          { path: ['pc', 'r1', 'r2', 'r3'], label: 'Echo → .99', tone: 'req' },
          { path: ['r3', 'r2', 'r1', 'pc'], label: 'Dest Unreachable', tone: 'bad', delay: 3.3 },
        ],
      },
    },
    {
      label: 'TTL = 1',
      tag: 'technique',
      title: 'Traceroute’s trick: TTL = 1',
      body: 'Traceroute is clever. It sends a test message with **TTL = 1** (only one stop allowed). The first router takes away 1, reaches 0, and throws it away. It sends back **Time Exceeded**. That note shows who sent it, so now you know **stop 1**! Traceroute tests each stop 3 times, which is why you see three times on each line.',
      analogy: 'Imagine sending a letter stamped “1 stop only”. The first post office sends back “ran out here, signed: Main Street office”.',
      deeper:
        'Traceroute deliberately sends a probe with **TTL = 1**. The first router decrements it to 0, discards it and returns **ICMP Time Exceeded**, and that reply’s source address reveals **hop 1**.\n\nLinux/macOS `traceroute` sends UDP probes to high ports by default; Windows `tracert` sends ICMP Echo Requests. The TTL trick is identical. Each hop is probed 3 times, which is why you see three timings per line.',
      callout: { kind: 'key', text: 'Traceroute turns the TTL safety counter into a measuring tape: a TTL of n runs out at stop n.' },
      scene: {
        active: ['r1'],
        packets: [
          { path: ['pc', 'r1'], label: 'TTL=1', tone: 'req' },
          { path: ['r1', 'pc'], label: 'Time Exceeded', tone: 'bad', delay: 1.2 },
        ],
        tables: [
          {
            title: 'traceroute example.com',
            cols: ['Hop', 'Address', 'Times'],
            rows: [['1', '192.168.1.1', '1.1  0.9  1.0 ms']],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
      metrics: { Hops: '1 found' },
    },
    {
      label: 'TTL = 3',
      tag: 'technique',
      title: 'Then TTL = 2, 3, …',
      body: 'Next, traceroute sends a message with **TTL = 2**. It gets past stop 1 and runs out at stop 2. Then **TTL = 3**: it passes R1 (now 2 left), passes R2 (1 left), and runs out at R3. R3 sends the Time Exceeded note back. So each line in the result is a different router. The times show how long the round trip to that stop took.',
      analogy: 'Now letters say “2 stops”, then “3 stops”. Each one gets a note back from a post office a little further away.',
      deeper:
        'Next the probes go out with **TTL = 2**, which survives hop 1 and expires at hop 2, then **TTL = 3**, expiring at hop 3. Here the TTL=3 probe passes R1 (TTL becomes 2) and R2 (1), and R3 sends the Time Exceeded back.\n\nEach line in the output therefore reports a different router. The times are the round trip to that hop.',
      scene: {
        active: ['r3'],
        packets: [
          { path: ['pc', 'r1'], label: 'TTL=3', tone: 'req' },
          { path: ['r1', 'r2'], label: 'TTL=2', tone: 'req', delay: 1.1 },
          { path: ['r2', 'r3'], label: 'TTL=1', tone: 'req', delay: 2.2 },
          { path: ['r3', 'r2', 'r1', 'pc'], label: 'Time Exceeded', tone: 'bad', delay: 3.4 },
        ],
        tables: [
          {
            title: 'traceroute example.com',
            cols: ['Hop', 'Address', 'Times'],
            rows: [
              ['1', '192.168.1.1', '1.1  0.9  1.0 ms'],
              ['2', '* * *', ''],
              ['3', '198.51.100.1', '14.2  13.9  14.5 ms'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
      metrics: { Hops: '3 found' },
    },
    {
      label: 'Arrived',
      tag: 'example',
      title: 'Reaching the end',
      body: 'With **TTL = 4**, the message finally reaches the server itself. The server doesn’t say “time’s up”, because it is the destination. Instead it answers **Port Unreachable** (Linux and Mac) or **Echo Reply** (Windows). Either way, traceroute knows it has arrived and stops. Read the list top to bottom. Where the times jump and stay high is where the slow link is.',
      analogy: 'It’s like the last letter reaching your friend’s house. Instead of a post office note, your friend writes back.',
      deeper:
        'With **TTL = 4** the probe finally reaches the server itself. The server is the destination, so instead of Time Exceeded it answers: **Port Unreachable** for UDP probes (nobody listens on port 33434+) or **Echo Reply** for `tracert`. Either way traceroute knows it has arrived and stops.\n\nRead the output top to bottom: where latency jumps and stays high is where the slow link is.',
      scene: {
        active: ['srv'],
        packets: [
          { path: ['pc', 'r1', 'r2', 'r3', 'srv'], label: 'TTL=4', tone: 'req' },
          { path: ['srv', 'r3', 'r2', 'r1', 'pc'], label: 'Port Unreachable', tone: 'ok', delay: 4.4 },
        ],
        tables: [
          {
            title: 'traceroute example.com',
            cols: ['Hop', 'Address', 'Times'],
            rows: [
              ['1', '192.168.1.1', '1.1  0.9  1.0 ms'],
              ['2', '* * *', ''],
              ['3', '198.51.100.1', '14.2  13.9  14.5 ms'],
              ['4', '93.184.216.34', '23.1  23.4  22.9 ms'],
            ],
            hi: [3],
            corner: 'tl',
          },
        ],
      },
      metrics: { RTT: '23.1 ms', Hops: '4 (done)' },
    },
    {
      label: '* * *',
      tag: 'tradeoff',
      title: 'What do the * * * mean?',
      body: 'Stop 2 showed `* * *`. That means no answer came back in time. Usually it’s **not** a problem! Many routers are set not to send “time’s up” notes, but they still pass real messages along just fine. The proof: stop 3 and the server answered. One slow stop that later stops don’t share is fine too. Worry only if **every stop after it** is slow or silent.',
      analogy: 'Imagine one post office that never sends notes back. Your letters still get through. It’s just a shy post office.',
      deeper:
        'Hop 2 printed `* * *`: no reply arrived within the timeout. Usually that is **not** a problem. Many routers rate-limit or disable ICMP Time Exceeded, or a firewall drops the probes, while still forwarding real traffic perfectly. Proof: hop 3 and the destination answered.\n\nSimilarly, one hop with high latency that later hops don’t share just means that router answers ICMP slowly. It only matters when **all later hops** stay slow or the trace stops for good.',
      callout: { kind: 'warn', text: 'If the stars continue all the way to the end, messages really are blocked, or the server ignores tests. Try `traceroute -I` (uses ICMP) or `-T -p 443` (uses TCP) instead.' },
      scene: {
        dim: ['r2'],
        active: ['r3', 'srv'],
        notes: [{ at: 'r2', text: 'Forwards traffic,\nbut won’t send ICMP', tone: 'data', pos: 'top' }],
        packets: [
          { path: ['pc', 'r1', 'r2'], label: 'TTL=2', tone: 'req', lost: true },
        ],
      },
    },
    {
      label: 'MTU',
      tag: 'concept',
      title: 'How big can a message be?',
      body: 'Every cable has an **MTU**, the biggest message it can carry: 1500 bytes on normal Ethernet, often less through a VPN. Big messages are marked “**don’t chop me**”. If a router’s next cable is too small, it sends back “**too big, use 1400**”. The sender makes smaller messages. If a firewall blocks that note, small things work but big downloads hang forever.',
      analogy: 'It’s like a truck reaching a low bridge. The bridge guard shouts “too tall, max 3 metres!”, so you use smaller trucks. If nobody shouts, you just get stuck.',
      deeper:
        'Every link has an **MTU**: 1500 bytes on Ethernet, often less over VPN tunnels or PPPoE. TCP sends 1500-byte packets with the **Don’t Fragment** bit set. If a router’s next link only takes 1400, it drops the packet and sends **ICMP Fragmentation Needed** (IPv6: *Packet Too Big*) with the allowed size. The sender shrinks its packets. That is **path MTU discovery**.\n\nIf a firewall blocks that ICMP, you get a **black hole**: small requests work, large transfers hang.',
      callout: { kind: 'tip', text: 'Test the biggest size that gets through: `ping -M do -s 1472 host` on Linux or `ping -f -l 1472 host` on Windows. 1472 plus 28 bytes of labels = 1500.' },
      scene: {
        active: ['r2'],
        notes: [{ at: 'r2', text: 'Next link MTU 1400', tone: 'data', pos: 'top' }],
        packets: [
          { path: ['pc', 'r1', 'r2'], label: '1500 B, DF', tone: 'data' },
          { path: ['r2', 'r1', 'pc'], label: 'Frag Needed: 1400', tone: 'bad', delay: 2.3 },
          { path: ['pc', 'r1', 'r2', 'r3', 'srv'], label: '1400 B', tone: 'ok', delay: 4.6 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- **ICMP** carries IP’s “something went wrong” and test messages.\n- **ping** asks “are you there?” and times the answer.\n- **traceroute** sends TTL 1, 2, 3… and collects a note from each stop.\n- `* * *` in the middle is usually fine; stars to the end are not.\n- Blocking ICMP can make big messages get stuck.',
      deeper:
        '- **ICMP** carries IP’s error and diagnostic messages: Echo, Destination Unreachable, Time Exceeded.\n- **ping** = Echo Request/Reply, giving reachability, RTT and loss.\n- **traceroute** sends TTL 1, 2, 3… and collects Time Exceeded from each hop.\n- `* * *` on a middle hop is usually harmless; stars to the end are not.\n- **PMTUD** depends on ICMP; blocking it creates MTU black holes.\n\nTry it: `tracert google.com` (Windows) or `mtr google.com` (Linux/macOS).',
      scene: { active: ['pc', 'r1', 'r2', 'r3', 'srv'] },
    },
  ],
  devNotes: [
    'A failed ping doesn’t prove a host is down: cloud VMs and many servers block ICMP. Test the actual service with `curl -v`, `nc -vz host 443` or `Test-NetConnection host -Port 443`.',
    'Use `mtr` (or `pathping` on Windows) instead of a single traceroute. It runs continuously and shows per-hop loss over time.',
    'When large requests or TLS handshakes hang over a VPN while small ones work, suspect MTU: lower the interface MTU or clamp TCP MSS on the tunnel.',
    'In security groups and firewalls, allow at least ICMP “fragmentation needed” (IPv4 type 3 code 4) and ICMPv6 “packet too big”, even if you block Echo.',
  ],
  interview: [
    {
      q: 'Explain how traceroute works.',
      a: 'It sends probes with TTL = 1, 2, 3 and so on. Each router decrements the TTL; the router where it hits zero drops the probe and returns ICMP **Time Exceeded**, revealing its address and the RTT to it. When the probe finally reaches the destination, the host replies with Port Unreachable (UDP probes) or Echo Reply (ICMP probes), and the trace ends. Each hop is usually probed three times.',
    },
    {
      q: 'A traceroute shows `* * *` at hop 5, but hops 6–10 respond normally. Is there a problem at hop 5?',
      a: 'Almost certainly not. Hop 5 is forwarding traffic, otherwise later hops couldn’t reply. It just isn’t generating ICMP Time Exceeded, because it is rate-limited, disabled or filtered. Router control planes also deprioritise ICMP, so high latency at one middle hop that doesn’t carry over to later hops is equally harmless.',
    },
    {
      q: 'Users on a VPN can log in to a web app but uploading large files hangs. What might be wrong?',
      a: 'A classic **PMTUD black hole**. The tunnel reduces the path MTU below 1500. Large packets with DF set are dropped by the router before the tunnel, and the ICMP Fragmentation Needed reply is blocked by a firewall, so the sender never shrinks its packets. Fix by allowing that ICMP, lowering the MTU, or clamping TCP MSS on the VPN gateway.',
    },
  ],
  pitfalls: [
    'Concluding a server is down because ping fails. Many hosts and cloud networks drop ICMP Echo.',
    'Panicking over `* * *` or high latency on a single middle hop when later hops are fine.',
    'Blocking all ICMP “for security”. It breaks path MTU discovery and, for IPv6, basic connectivity.',
    'Assuming traceroute shows the return path. Routing is often asymmetric; replies may take a completely different route.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'network',
  num: 4,
  title: 'Network Layer',
  blurb: 'IP addresses, subnets, routing, NAT, IPv6 and ICMP: how packets find their way across many networks to the right machine.',
  lessons: [ipv4Addressing, subnettingCidr, routingForwarding, nat, ipv6, icmpPingTraceroute],
  quiz: [
    {
      q: 'How many usable host addresses does a /27 subnet provide?',
      options: ['32', '30', '62', '14'],
      answer: 1,
      explain: 'A /27 leaves 5 host bits: 2⁵ = 32 addresses, minus the network and broadcast addresses = 30 usable hosts.',
    },
    {
      q: 'A host is configured as 172.16.5.130/25. What are its network and broadcast addresses?',
      options: [
        '172.16.5.0 and 172.16.5.127',
        '172.16.0.0 and 172.16.255.255',
        '172.16.5.128 and 172.16.5.254',
        '172.16.5.128 and 172.16.5.255',
      ],
      answer: 3,
      explain: 'A /25 has a block size of 128, so 130 falls in the 128–255 block: network 172.16.5.128, broadcast 172.16.5.255 (.254 is the last usable host).',
    },
    {
      q: 'Over a new site-to-site VPN, SSH logins work but large `git push` operations hang. The network team blocks all ICMP. What is the most likely cause?',
      options: [
        'The VPN is dropping all TCP traffic on port 22',
        'DNS is resolving the Git server to the wrong IP',
        'A path MTU discovery black hole: ICMP “fragmentation needed” replies are blocked',
        'The routing table has no default route',
      ],
      answer: 2,
      explain: 'Small packets fit through the tunnel but full-size ones with DF set are dropped, and the ICMP telling the sender to shrink them never arrives. Allow that ICMP or clamp the MSS.',
    },
    {
      q: 'A router has routes 10.0.0.0/8 → A, 10.1.0.0/16 → B, 10.1.2.0/24 → C and 0.0.0.0/0 → D. Where does it send a packet for 10.1.9.9?',
      options: ['B', 'A', 'C', 'D'],
      answer: 0,
      explain: '10.1.9.9 matches /8, /16 and /0 but not 10.1.2.0/24. The longest matching prefix is 10.1.0.0/16, so it goes to B.',
    },
    {
      q: 'A colleague runs a dev server on their home laptop (192.168.0.15:3000). You try their public IP on port 3000 and the connection times out. Why?',
      options: [
        'Port 3000 is a well-known port that ISPs block',
        'Private addresses cannot run servers',
        'Their router’s NAT has no mapping for unsolicited inbound traffic on that port',
        'Their laptop’s TTL is set too low',
      ],
      answer: 2,
      explain: 'NAT only creates mappings for outbound flows, so an inbound packet to port 3000 is dropped unless a port-forwarding rule exists (and even that fails behind CGNAT).',
    },
    {
      q: 'A traceroute shows `* * *` at hop 4, but hops 5 to 11 respond normally and the destination is reached. What does that mean?',
      options: [
        'Hop 4 is dropping all traffic and the route is broken',
        'Packets are looping between hops 4 and 5',
        'The destination is blocking ICMP',
        'Hop 4 forwards traffic but doesn’t send (or rate-limits) ICMP Time Exceeded, which is usually harmless',
      ],
      answer: 3,
      explain: 'Later hops could only reply if hop 4 forwarded the probes. It simply doesn’t generate ICMP replies, which is common and not a fault.',
    },
    {
      q: 'Which is the correct compressed form of 2001:0db8:0000:0000:0000:0001:0000:0001?',
      options: ['2001:db8::1::1', '2001:db8::1:0:1', '2001:db8:0:1:0:1', '2001:db8::1:1'],
      answer: 1,
      explain: 'Drop leading zeros and replace the longest zero run (three groups) with `::` once; the single remaining zero group stays as `0`. Two `::` would be ambiguous.',
    },
  ],
  terms: {
    SNAT: { full: 'Source Network Address Translation', desc: 'Rewriting the source address of outgoing packets, e.g. private to public.' },
    DNAT: { full: 'Destination Network Address Translation', desc: 'Rewriting the destination of incoming packets, e.g. port forwarding to an internal host.' },
    CGNAT: { full: 'Carrier-Grade NAT', desc: 'A large NAT run by an ISP that shares one public IPv4 address among many customers.' },
    STUN: { full: 'Session Traversal Utilities for NAT', desc: 'A protocol that tells a client which public IP and port its NAT maps it to.' },
    TURN: { full: 'Traversal Using Relays around NAT', desc: 'A relay server used when two peers cannot connect directly through NAT.' },
    ICE: { full: 'Interactive Connectivity Establishment', desc: 'The framework (used by WebRTC) that tries direct, STUN and TURN paths to connect peers.' },
    UPnP: { full: 'Universal Plug and Play', desc: 'Lets apps ask a home router to open port mappings automatically.' },
    RA: { full: 'Router Advertisement', desc: 'An ICMPv6 message in which a router announces the prefix and itself as gateway.' },
    RS: { full: 'Router Solicitation', desc: 'An ICMPv6 message a host sends to ask routers to advertise themselves.' },
    DAD: { full: 'Duplicate Address Detection', desc: 'IPv6 check that no other host on the link already uses an address.' },
    ICMPv6: { full: 'ICMP for IPv6', desc: 'IPv6’s control protocol; also carries Neighbor Discovery and Router Advertisements.' },
    DHCPv6: { full: 'DHCP for IPv6', desc: 'Stateful address and option assignment for IPv6, an alternative or complement to SLAAC.' },
    NAT64: { full: 'NAT from IPv6 to IPv4', desc: 'Translates between IPv6-only clients and IPv4-only servers (paired with DNS64).' },
    AAAA: { full: 'IPv6 address record', desc: 'The DNS record type that maps a name to an IPv6 address (A is for IPv4).' },
    PMTUD: { full: 'Path MTU Discovery', desc: 'Finding the smallest MTU along a path using ICMP “too big” messages.' },
    DF: { full: 'Don’t Fragment (bit)', desc: 'IPv4 header flag telling routers to drop rather than fragment a too-large packet.' },
    ALG: { full: 'Application Layer Gateway', desc: 'A NAT helper that rewrites addresses embedded in protocols like FTP or SIP.' },
    SIP: { full: 'Session Initiation Protocol', desc: 'Signalling protocol used to set up VoIP calls.' },
    SEND: { full: 'Secure Neighbor Discovery', desc: 'Cryptographic protection for IPv6 Neighbor Discovery (rarely deployed).' },
    TCAM: { full: 'Ternary Content-Addressable Memory', desc: 'Router hardware that performs longest-prefix lookups in a single clock cycle.' },
    APIPA: { full: 'Automatic Private IP Addressing', desc: 'Windows’ self-assigned 169.254.x.x address when DHCP fails.' },
    PPPoE: { full: 'Point-to-Point Protocol over Ethernet', desc: 'Used by many DSL/fibre ISPs; reduces the MTU to 1492 bytes.' },
  },
};

export default chapter;
