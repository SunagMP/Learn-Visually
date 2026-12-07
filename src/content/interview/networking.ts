import type { Scenario } from '../types';

const scenarios: Scenario[] = [
  // ───────────── 1. Foundations ─────────────
  {
    id: 'iv-net-fast-plan-slow-app',
    chapter: 'foundations',
    lesson: 'bandwidth-latency',
    title: 'Gigabit plan, but the app feels slow',
    kind: 'conceptual',
    difficulty: 'Beginner',
    minutes: 6,
    prompt:
      'A user in Mumbai has a 1 Gbps fibre plan. A speed test shows 940 Mbps, yet your web app hosted in Virginia takes 4 seconds to load a page made of 60 small requests. Explain why a fast connection can still feel slow, and what you would change.',
    clarify: [
      'What is the round-trip time (RTT) from the user to the server?',
      'Are the 60 requests sequential or parallel, and over how many connections?',
      'How large is the total payload?',
      'Is the slowness at first load only, or on every navigation?',
    ],
    hints: [
      'Bandwidth and latency are different measurements. Which one does a speed test mostly measure?',
      'Think about how many round trips are needed before the page is usable.',
      'Physics sets a floor on RTT between continents.',
    ],
    approach: [
      'Separate bandwidth (bits per second, the width of the pipe) from latency (the time for one bit to travel, the length of the pipe).',
      'Estimate RTT Mumbai to Virginia: about 200 ms, bounded by the speed of light in fibre (~200,000 km/s).',
      'Count round trips: DNS, TCP handshake, TLS handshake, then request waves. 60 requests over 6 connections is about 10 waves.',
      'Compute: 10 waves x 200 ms = 2 s of pure waiting before any bandwidth matters; the payload itself may be only 1 MB (8 ms at 1 Gbps).',
      'Reduce round trips: HTTP/2 multiplexing, bundling, connection reuse, preconnect.',
      'Reduce distance: serve from a CDN edge or region near the user.',
    ],
    tradeoffs: [
      'CDN or regional deployment — cuts RTT dramatically, but adds cost and cache invalidation complexity.',
      'Bundling assets — fewer requests, but a change to one file invalidates the whole bundle cache.',
      'Upgrading the user’s plan — easy to sell, but does almost nothing because latency is the bottleneck.',
    ],
    answer:
      'Bandwidth is how much data the pipe carries per second; **latency** is how long one trip takes. A speed test measures big transfers, so it mostly shows bandwidth. A web page with 60 small requests is **latency-bound**: each request waits for a **round trip**.\n\nMumbai to Virginia is about **200 ms RTT**. Before the first byte, we pay DNS (1 RTT), the **TCP handshake** (1 RTT) and TLS (1 to 2 RTTs). Then the browser opens roughly 6 connections, so 60 requests become about 10 waves of 200 ms, which is **2 seconds** of pure waiting. The data itself, say 1 MB, takes only about 8 ms at 1 Gbps.\n\nSo upgrading the plan will not help. I would:\n- put a **CDN** or regional edge near users to cut RTT;\n- use **HTTP/2 or HTTP/3** so requests multiplex on one connection;\n- reuse connections, add `preconnect`, bundle small files;\n- measure with `curl -w` timing fields to prove where time goes.\n\nIn short: reduce the number of round trips and the distance of each one.',
    followUps: [
      'What is the bandwidth-delay product and why does it matter for a single TCP download?',
      'How would you measure time to first byte versus transfer time?',
    ],
    mistakes: [
      'Saying "get more bandwidth" without computing round trips.',
      'Confusing latency with throughput or with jitter.',
    ],
  },
  {
    id: 'iv-net-circuit-vs-packet',
    chapter: 'foundations',
    lesson: 'switching-and-topologies',
    title: 'Why the Internet uses packet switching',
    kind: 'scenario',
    difficulty: 'Beginner',
    minutes: 6,
    prompt:
      'A startup wants a dedicated line per customer to guarantee performance: 1,000 customers each needing 10 Mbps peak but averaging 0.5 Mbps. Their ISP proposes shared packet-switched links instead. Convince or dissuade them with numbers.',
    clarify: [
      'How bursty is the traffic: are all customers busy at once?',
      'Is the traffic delay-sensitive (voice) or elastic (downloads)?',
      'What is the cost per dedicated circuit versus a shared link?',
      'What happens to a customer’s service when the link is saturated?',
    ],
    hints: [
      'Compare reserving the peak for everyone with sharing based on the average.',
      'Idle time on a reserved circuit is wasted capacity.',
      'What is the price of sharing when everyone becomes busy at the same moment?',
    ],
    approach: [
      'Define circuit switching: reserve a path and capacity for the whole session, idle or not.',
      'Define packet switching: chop data into packets, route each independently, share links statistically.',
      'Compute dedicated capacity: 1,000 x 10 Mbps = 10 Gbps reserved, mostly idle.',
      'Compute shared: average load is 1,000 x 0.5 = 500 Mbps; a 1 Gbps shared link with 2x headroom handles it, 10x cheaper.',
      'Discuss the cost: queuing delay, jitter and packet loss under congestion; no guarantee.',
      'Recommend packet switching with QoS or a small reserved class for latency-sensitive traffic.',
    ],
    tradeoffs: [
      'Circuit switching — guaranteed bandwidth and constant delay, but wasteful for bursty data.',
      'Packet switching — statistical multiplexing and resilience to link failure, but variable delay and possible loss.',
      'Hybrid QoS — protects voice and critical flows, but adds configuration and policing complexity.',
    ],
    answer:
      'I would recommend **packet switching**, because the traffic is **bursty**. Dedicated circuits would reserve 1,000 x 10 Mbps = **10 Gbps** even though average demand is only about **500 Mbps**. That is a 20x overprovision, paid for in idle time.\n\nWith **packet switching** data is cut into packets, each carries a destination address and every router forwards it independently. Links are shared through **statistical multiplexing**: it is very unlikely that all 1,000 customers peak simultaneously, so a 1 Gbps link with headroom serves everyone. It is also resilient: if a link dies, routers re-route packets.\n\nThe cost is that there is no guarantee. When many users burst together, packets sit in **queues**, delay grows (queuing delay and **jitter**) and buffers overflow into **loss**. Protocols like TCP back off to cope.\n\nIf some customers need strict latency, such as voice, I would add **QoS** classes or a small reserved slice rather than going back to circuits for everyone. Overall: share by default, guarantee only where it pays off.',
    followUps: [
      'Where does circuit-like behaviour still exist today (MPLS, leased lines)?',
      'What are the four kinds of packet delay?',
    ],
    mistakes: [
      'Claiming packet switching has no downsides.',
      'Forgetting to use the numbers: peak versus average.',
    ],
  },

  // ───────────── 2. Layered Models ─────────────
  {
    id: 'iv-net-layer-blame',
    chapter: 'layers',
    lesson: 'osi-model',
    title: 'Using layers to localise a fault',
    kind: 'scenario',
    difficulty: 'Beginner',
    minutes: 7,
    prompt:
      'Users in one office report "the internet is down". Wi-Fi shows connected, but websites time out. Walk through how you would use the OSI model to isolate the fault quickly.',
    clarify: [
      'Is it all users or one device? Wired and wireless?',
      'Can they reach internal resources, and can they ping by IP?',
      'Did anything change recently (switch, firewall, ISP)?',
      'Are DNS names resolving?',
    ],
    hints: [
      'Start at the bottom and move up, or split the stack in half.',
      'Ping an IP address, then a hostname, to separate two layers of problem.',
      'Which layer does "connected to Wi-Fi" prove?',
    ],
    approach: [
      'Layer 1/2: link light, Wi-Fi association, `ip link` shows UP. Wi-Fi connected proves layers 1 and 2 only.',
      'Layer 3 local: check the IP lease (`ip addr`); a 169.254.x.x address means DHCP failed.',
      'Layer 3 gateway: `ping` the default gateway, then `ping 8.8.8.8`.',
      'If IP ping works but names fail, it is DNS (layer 7): `nslookup example.com`.',
      'Layer 4: `curl -v` or `nc -zv host 443` to check the port is reachable.',
      'Layer 7: check the application, proxy settings and TLS errors.',
    ],
    tradeoffs: [
      'Bottom-up — systematic and rarely misses, but slow when the fault is obviously high-level.',
      'Divide and conquer (ping 8.8.8.8 first) — fastest in practice, but requires knowing what each result implies.',
      'Top-down — good for app problems, but assumes the network below is healthy.',
    ],
    answer:
      'I use the **layers** as a checklist so I stop guessing. "Connected to Wi-Fi" only proves **layers 1 and 2**, so I move up.\n\nFirst, check **layer 3**: does the laptop have a valid IP? `ip addr` or `ipconfig`. A **169.254.x.x** address means **DHCP** failed. If it has an address, I ping the **default gateway**, then a public IP such as `8.8.8.8`.\n\nThat last test splits the problem in half:\n- if pinging `8.8.8.8` works but `ping example.com` fails, the network is fine and **DNS** is broken;\n- if pinging `8.8.8.8` fails but the gateway works, the issue is the router, NAT or the ISP uplink, so I run `traceroute 8.8.8.8` to see where it dies.\n\nIf IP and DNS are both fine, I test **layer 4** with `nc -zv example.com 443` and **layer 7** with `curl -v https://example.com`, looking for proxy, certificate or firewall problems.\n\nThe point is to prove each layer healthy and move up, so every test removes a whole category of causes.',
    followUps: [
      'How does the TCP/IP model map onto what you just did?',
      'Which layer does a switch operate at, and does that change the checks?',
    ],
    mistakes: [
      'Restarting everything before collecting any evidence.',
      'Pinging a hostname first, which mixes DNS and connectivity failures.',
    ],
  },
  {
    id: 'iv-net-encapsulation-overhead',
    chapter: 'layers',
    lesson: 'encapsulation',
    title: 'Header overhead on small packets',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 7,
    prompt:
      'An IoT device sends 20-byte sensor readings over TCP/IPv4 over Ethernet, 50 times a second. Operations asks why the uplink usage is far higher than 20 bytes x 50. Show what happens to the data as it goes down the stack and how much goes on the wire.',
    clarify: [
      'Is TLS in use, and does each reading use a new connection?',
      'Is the link Ethernet or Wi-Fi, and is there a VPN?',
      'Do the readings need reliable delivery?',
      'Can several readings be batched?',
    ],
    hints: [
      'Each layer adds its own header (and Ethernet a trailer).',
      'Add up the minimum header sizes.',
      'Also remember the ACKs flowing back.',
    ],
    approach: [
      'Describe encapsulation: data, then segment (TCP header), packet (IP header), frame (Ethernet header + FCS).',
      'Add sizes: TCP 20 B + IPv4 20 B + Ethernet 14 B header + 4 B FCS = 58 B overhead.',
      'Per reading: 20 B payload + 58 B = 78 B on the wire; useful data is about 26%.',
      'Remember Ethernet minimum frame 64 B, plus preamble and inter-frame gap (~20 B), so cost is even higher.',
      'Add ACK traffic: each ACK is a 58 B+ frame without data.',
      'Fix by batching readings, using UDP/MQTT with batching, or compressing headers.',
    ],
    tradeoffs: [
      'Batching readings — amortises headers (10 readings = 200 B in one packet), but adds latency.',
      'UDP instead of TCP — saves 12+ B of header and no ACKs, but you lose reliability and ordering.',
      'Persistent connection — avoids handshake cost, but holds state on the server.',
    ],
    answer:
      '**Encapsulation** means every layer wraps the data from the layer above with its own header. A 20-byte reading becomes a **TCP segment** (20 B header), then an **IP packet** (20 B header), then an **Ethernet frame** (14 B header plus 4 B **FCS** trailer). That is **58 bytes of overhead** for 20 bytes of payload, so only about 26% of what we send is useful.\n\nIt is worse in practice. Ethernet pads frames to a **64-byte minimum**, and the preamble and inter-frame gap cost another 20 bytes of wire time. Each TCP segment also triggers an **ACK**, which is a separate frame with no payload. At 50 readings per second, the real load is well above the naive 1 KB/s.\n\nI would fix it by:\n- **batching** readings, say 10 per packet, so one set of headers covers 200 bytes;\n- using a persistent connection to avoid repeated handshakes;\n- considering **UDP** or MQTT if loss is acceptable.\n\nThe trade-off is latency, since a batch waits to fill, so I would pick the batch size from how stale the data is allowed to be.',
    followUps: [
      'What changes in these numbers with TLS or a VPN tunnel?',
      'How does the MTU of 1500 bytes affect large payloads?',
    ],
    mistakes: [
      'Ignoring that ACKs and handshakes are also traffic.',
      'Calling the TCP unit a "packet" and the IP unit a "segment".',
    ],
  },

  // ───────────── 3. Link Layer ─────────────
  {
    id: 'iv-net-switch-flooding',
    chapter: 'link',
    lesson: 'switches-mac-table',
    title: 'A switch that acts like a hub',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'After a network change, a packet capture on a laptop plugged into an access switch sees unicast traffic between two other hosts. Throughput on the switch has also dropped and CPU is high. A colleague says "the switch is acting like a hub". What could cause this and how do you confirm and fix it?',
    clarify: [
      'Did the problem start after a topology change or new uplink?',
      'Does the MAC table show many entries moving between ports?',
      'Is there spanning tree running, and has it reconverged recently?',
      'Is this one VLAN or all of them?',
    ],
    hints: [
      'A switch floods a frame when it does not know the destination port.',
      'What empties or overflows a MAC table?',
      'Loops make the same MAC appear on two ports repeatedly.',
    ],
    approach: [
      'Recall the behaviour: learn source MACs per port; if the destination is unknown, or broadcast, flood out all ports except ingress.',
      'Check the table: `show mac address-table` and its size versus capacity; look for aging timeout (default 300 s).',
      'Cause 1: MAC table full, from a MAC flooding attack or too many VMs; new entries cannot be learned so frames flood.',
      'Cause 2: a layer 2 loop or STP topology change; MAC flapping (`show logging | include MOVE`) and a broadcast storm.',
      'Cause 3: asymmetric routing, so the switch never sees the destination’s source MAC and the entry ages out.',
      'Fix: enable port security, STP with BPDU guard, correct the loop, or shorten the asymmetric path.',
    ],
    tradeoffs: [
      'Port security (MAC limit per port) — stops table exhaustion, but can lock out legitimate VMs or hubs.',
      'Longer MAC aging — fewer unknown-unicast floods, but stale entries after a host moves.',
      'STP/RSTP with BPDU guard — prevents loops, but a misconfigured edge port gets shut down.',
    ],
    answer:
      'A switch is only hub-like when it does not know where a destination is. It **learns** the source MAC of every frame against the ingress port, and forwards by looking up the **destination MAC**. If the destination is unknown, it **floods** to every port in the VLAN.\n\nSo I look for why lookups are failing. I would run `show mac address-table count` and compare it with the hardware limit. If the table is full, a **MAC flooding attack** or a large virtualised segment is the likely cause, since new addresses cannot be learned.\n\nThe second suspect is a **layer 2 loop**. Frames circulate, the same MAC keeps jumping between two ports (**MAC flapping**, visible in logs), broadcasts multiply and the CPU spikes. I would check **spanning tree** state and look for a recent topology change or a cable plugged into two switches.\n\nThird: **asymmetric traffic**. If a host only ever receives and never transmits through this switch, its entry ages out after 300 seconds and traffic to it floods.\n\nFixes: **port security** with a MAC limit, **BPDU guard** on edge ports, removing the loop, and tuning the aging time.',
    followUps: [
      'How would an attacker use this flooding to sniff traffic?',
      'What is the difference between RSTP and classic STP convergence time?',
    ],
    mistakes: [
      'Replacing the switch before checking the MAC table or loops.',
      'Forgetting broadcast and unknown-unicast are flooded by design.',
    ],
  },
  {
    id: 'iv-net-arp-duplicate-ip',
    chapter: 'link',
    lesson: 'arp',
    title: 'Intermittent connectivity and duplicate IP',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'A printer at 10.0.5.20 works for a few minutes, then users cannot reach it for a while, then it works again. Pinging from your laptop alternates between replies and "Destination Host Unreachable". Find out why.',
    clarify: [
      'Is the IP static or from DHCP, and is there a reservation?',
      'Is the problem in one subnet only?',
      'What does `arp -a` show for 10.0.5.20 over time?',
      'Did a new device recently join?',
    ],
    hints: [
      'What does ARP map, and what can corrupt that mapping?',
      'Look at whether the MAC for the same IP changes.',
      'Two devices claiming one address take turns replying.',
    ],
    approach: [
      'Recall ARP: IP to MAC resolution through broadcast requests; replies cached for minutes.',
      'Observe: run `arp -a | findstr 10.0.5.20` repeatedly; note the MAC.',
      'If the MAC flips between two values, there are two devices with the same IP (duplicate IP).',
      'Capture with `tcpdump -n -e arp host 10.0.5.20` and see two different source MACs answering.',
      'Identify the rogue device by OUI vendor prefix and the switch port from the MAC table.',
      'Fix: set a DHCP reservation, remove the static conflict, and enable DHCP snooping / dynamic ARP inspection if spoofing.',
    ],
    tradeoffs: [
      'DHCP reservations — central, predictable addresses, but need the MAC inventory kept up to date.',
      'Static IPs on devices — independent of DHCP uptime, but easily collide with the pool.',
      'Dynamic ARP Inspection — blocks spoofing, but requires DHCP snooping and careful setup.',
    ],
    answer:
      '**ARP** resolves an IP to a **MAC** on the local segment. Hosts broadcast "who has 10.0.5.20?" and cache the answer. If two devices claim the same IP, both reply, and whoever answered last wins the cache. That fits the symptom: reachable, then not, as the cache flips.\n\nTo confirm, I would check the neighbour table repeatedly with `arp -a` and see whether the **MAC for 10.0.5.20 changes**. Then I would run `tcpdump -n -e arp host 10.0.5.20` and look for two different source MACs answering. A **gratuitous ARP** from a host that just came up is another giveaway.\n\nOnce I have both MACs I use the **OUI** vendor prefix and the **switch MAC table** (`show mac address-table address <mac>`) to find the second device and its port. Often it is a laptop with a static address that is inside the DHCP pool.\n\nThe fix is to remove the conflict, make the printer use a **DHCP reservation**, and exclude static ranges from the pool. If it is malicious, **ARP spoofing**, I would turn on **DHCP snooping** and **Dynamic ARP Inspection**.',
    followUps: [
      'How does gratuitous ARP help failover with a virtual IP?',
      'Why does ARP not cross a router?',
    ],
    mistakes: [
      'Rebooting the printer repeatedly without checking the ARP cache.',
      'Assuming it is a cable fault because ping is intermittent.',
    ],
  },

  // ───────────── 4. Network Layer ─────────────
  {
    id: 'iv-net-subnet-plan',
    chapter: 'network',
    lesson: 'subnetting-cidr',
    title: 'Carve up 10.20.0.0/16 for an office',
    kind: 'scenario',
    difficulty: 'Intermediate',
    minutes: 9,
    prompt:
      'You are given 10.20.0.0/16 for a new site with: 500 employees (wired+Wi-Fi), 120 servers, 40 IP phones, a 2-device point-to-point link, and growth of 50% in two years. Design the subnet plan, show the masks and usable hosts, and justify the choices.',
    clarify: [
      'Should voice, servers and users be in separate VLANs/subnets?',
      'Is the growth estimate per group or overall?',
      'Do we need to leave room for more sites to summarise routes?',
      'Is IPv6 also planned?',
    ],
    hints: [
      'Usable hosts = 2^n - 2, where n is host bits.',
      'Size for growth, then round up to the next power of two.',
      'Keep subnets contiguous so they can be summarised.',
    ],
    approach: [
      'Users: 500 x 1.5 = 750, needs 10 host bits, so /22 (1,022 usable) 10.20.0.0/22.',
      'Servers: 120 x 1.5 = 180, so /24 (254 usable) 10.20.4.0/24.',
      'Phones: 40 x 1.5 = 60, so /25 (126 usable) 10.20.5.0/25, or /26 (62) if tight.',
      'Point-to-point: /31 (RFC 3021) or /30, e.g. 10.20.5.128/30.',
      'Allocate largest first, aligned on block boundaries, to avoid fragmentation.',
      'Leave 10.20.8.0 onwards unallocated; summarise the site as 10.20.0.0/20 for the WAN.',
    ],
    tradeoffs: [
      'One big user /22 — simple, but a large broadcast domain (1,000 hosts) hurts performance.',
      'Several smaller /24 user subnets — smaller broadcast domains and better policy, but more routing and VLANs.',
      'Tight sizing — conserves space, but renumbering is painful when growth exceeds the estimate.',
    ],
    answer:
      'I allocate the **largest block first**, aligned on its boundary, and size each subnet for **growth**.\n\n- **Users**: 500 plus 50% is 750, so I need 10 host bits. That is a **/22** (255.255.252.0), 1,022 usable hosts: `10.20.0.0/22`.\n- **Servers**: 120 plus 50% is 180, so a **/24**, 254 usable: `10.20.4.0/24`.\n- **Phones**: 40 plus 50% is 60, so a **/25** (126 usable) gives breathing room: `10.20.5.0/25`.\n- **Point-to-point link**: **/30** (2 usable) or a /31 on modern gear: `10.20.5.128/30`.\n\nEverything sits in `10.20.0.0` to `10.20.7.255`, so the whole site **summarises** as `10.20.0.0/21`. I would reserve the rest of the /16 for other sites.\n\nI would actually split the 1,000-host user /22 into four /24 VLANs if the floors allow, since a **broadcast domain** that large generates a lot of ARP and DHCP noise. The cost is more routing and ACL complexity.\n\nFinally I would document it in IPAM and plan the IPv6 /64 per VLAN in parallel.',
    followUps: [
      'How many addresses are in a /27 and what is the mask?',
      'How would you summarise 10.20.4.0/24 and 10.20.5.0/24 into one route?',
    ],
    mistakes: [
      'Forgetting network and broadcast addresses when computing usable hosts.',
      'Allocating small subnets first so large ones no longer fit aligned.',
    ],
  },
  {
    id: 'iv-net-no-route-debug',
    chapter: 'network',
    lesson: 'routing-forwarding',
    title: 'Reachable one way, not the other',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'Host A (10.1.1.10) in the HQ can ping host B (10.2.2.20) in a branch, and B’s replies are lost. Traceroute from A shows all hops to B, traceroute from B stops at its gateway. Two routers, R1 at HQ and R2 at the branch, connect via a WAN link. Diagnose.',
    clarify: [
      'Do both routers have routes to both subnets?',
      'Is there a firewall or ACL in the path, and is it stateful?',
      'Is there more than one path (asymmetric routing)?',
      'What does `ip route get` say on B?',
    ],
    hints: [
      'A packet arriving proves the forward route. What about the return route?',
      'Which table does each hop consult?',
      'Check the default gateway of B and the route for 10.1.1.0/24.',
    ],
    approach: [
      'Restate: forward path A to B works, return B to A fails at B’s gateway.',
      'On B: `ip route get 10.1.1.10` to confirm the next hop; check its gateway is R2.',
      'On R2: `show ip route 10.1.1.0`; look for a missing route or a wrong next hop.',
      'Remember longest-prefix match: a more specific wrong route (e.g. a /24 pointing at a dead link) beats the default.',
      'Check ACLs and stateful firewalls for asymmetric flows; a firewall that saw only the SYN will drop the reply.',
      'Fix the missing/wrong route (static or routing protocol), then verify both traceroutes and capture on both ends.',
    ],
    tradeoffs: [
      'Static routes — predictable and simple, but do not adapt to failures.',
      'Dynamic routing (OSPF/BGP) — self-healing and scalable, but more config and convergence behaviour to understand.',
      'Default route only at the branch — minimal config, but hides missing specific routes and may blackhole.',
    ],
    answer:
      'Forwarding is **hop by hop**, and each router decides on its own using **longest-prefix match**. Since A’s traffic reaches B, the forward path is fine; the failure is in the **return** path, and the B-side traceroute stops at its gateway, R2.\n\nI would go to R2 first: `show ip route 10.1.1.0` and `show ip route 10.1.1.10`. Typical findings are:\n- **no route** back to the HQ subnet and no default;\n- a **more specific route** pointing at the wrong next hop or a down interface, which beats the default under longest-prefix match;\n- a wrong **default gateway** configured on B itself (`ip route get 10.1.1.10`).\n\nIf the route looks right, I would suspect an **asymmetric path** through a **stateful firewall** that only saw one direction, or an **ACL** that permits the request but not the reply. A `tcpdump -ni wan0 icmp` on both ends shows exactly where packets disappear.\n\nThe fix is to add or correct the route (or fix the routing protocol adjacency), then retest in both directions. I also check **ICMP unreachable** messages, since they tell you which router had no route.',
    followUps: [
      'How does a stateful firewall behave with asymmetric routing?',
      'What is the difference between a routing table and a forwarding table (FIB)?',
    ],
    mistakes: [
      'Testing only from A and concluding the path is fine.',
      'Forgetting that the return path is chosen independently.',
    ],
  },

  // ───────────── 5. Transport ─────────────
  {
    id: 'iv-net-syn-backlog',
    chapter: 'transport',
    lesson: 'tcp-handshake',
    title: 'Connections time out under a traffic spike',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 9,
    prompt:
      'During a flash sale, 5% of clients to your web server time out on connect while the CPU is only 30% busy. `ss -s` shows thousands of connections in SYN-RECV, and `nstat` reports TcpExtListenOverflows increasing. What is going on and what do you do?',
    clarify: [
      'Is the traffic legitimate or a SYN flood?',
      'What are `somaxconn` and the application’s `listen()` backlog?',
      'Is the app slow at calling `accept()`?',
      'Is there a load balancer in front, and is SYN cookies enabled?',
    ],
    hints: [
      'There are two queues in the handshake. Name them.',
      'Which side of the handshake does the server hold state for?',
      'CPU being low suggests a limit rather than overload.',
    ],
    approach: [
      'Explain two queues: SYN queue (half-open, SYN-RECV) and accept queue (completed, waiting for `accept()`).',
      'Check overflow counters: `nstat -az | grep -i listen` and `ss -lnt` (Recv-Q versus Send-Q on the listener).',
      'If Recv-Q is at its limit, the accept queue is full: the app is not accepting fast enough or backlog is too small.',
      'If SYN-RECV is large and sources are random, suspect a SYN flood; check `net.ipv4.tcp_syncookies`.',
      'Tune: raise `net.core.somaxconn`, the app’s listen backlog and `tcp_max_syn_backlog`.',
      'Fix the root cause: more accept threads or workers, rate limit, or put a load balancer / SYN proxy in front.',
    ],
    tradeoffs: [
      'Larger backlog — absorbs bursts, but hides a slow application and increases queueing delay.',
      'SYN cookies — survive floods without per-connection memory, but lose some TCP options (window scale).',
      'More workers — improves accept rate, but adds memory and contention.',
    ],
    answer:
      'The **3-way handshake** uses two kernel queues. The **SYN queue** holds half-open connections (SYN-RECV) until the final ACK; the **accept queue** holds completed connections waiting for the application to call `accept()`. When either overflows, the kernel drops the SYN or ACK and the client retries after 1, 2, 4 seconds, which is exactly a connect **timeout**.\n\nThe rising `ListenOverflows` counter points at the **accept queue**. I would check `ss -lnt`: for a listening socket **Recv-Q** is the current accept queue length and **Send-Q** is its maximum. If Recv-Q equals Send-Q, the app is not accepting fast enough, or the backlog (min of `listen()` argument and `net.core.somaxconn`, often only 128) is too small. Low CPU suggests the process is blocked on something, like a single accept thread or a slow downstream.\n\nIf the half-open count is huge and sources look random, it is a **SYN flood**; I would verify `tcp_syncookies=1`.\n\nFixes: raise `somaxconn` and the app backlog, add worker threads or processes, and put a load balancer in front. A bigger backlog only masks a slow app, so I would fix the throughput problem too.',
    followUps: [
      'How do SYN cookies encode state without storing it?',
      'What is TIME-WAIT and why can it exhaust ephemeral ports on a client?',
    ],
    mistakes: [
      'Blaming the network without looking at the listener queues.',
      'Raising the backlog only in sysctl but not in the application.',
    ],
  },
  {
    id: 'iv-net-slow-download-wan',
    chapter: 'transport',
    lesson: 'flow-congestion-control',
    title: 'Slow single-stream transfers on a fast WAN',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'A nightly backup over a 1 Gbps link with 80 ms RTT between two data centres gets only 50 Mbps on one TCP stream, while `iperf3 -P 16` reaches 900 Mbps. Packet loss is about 0.01%. Explain and fix.',
    clarify: [
      'What are the TCP window sizes and OS buffer settings?',
      'Which congestion control algorithm is in use?',
      'Is the loss random or bursty?',
      'Can the backup tool use parallel streams?',
    ],
    hints: [
      'Compute bandwidth times delay.',
      'Throughput is at most window divided by RTT.',
      'Even a tiny loss rate can hurt a loss-based algorithm over a long path.',
    ],
    approach: [
      'Compute BDP: 1 Gbps x 80 ms = 10 MB of data needed in flight to fill the pipe.',
      'Check window: if rwnd is 64 KB, max rate = 64 KB / 0.08 s = ~6.5 Mbps; with 400 KB, ~40 Mbps.',
      'Check buffers: `sysctl net.ipv4.tcp_rmem tcp_wmem` and window scaling enabled.',
      'Check congestion control: `sysctl net.ipv4.tcp_congestion_control`; Reno/CUBIC collapse cwnd on loss, which is slow to recover at 80 ms RTT.',
      'Fix: raise buffer maxima to about 16-32 MB, consider BBR, and use parallel streams.',
      'Verify with `ss -ti` (cwnd, rtt, retrans) and `iperf3` single stream.',
    ],
    tradeoffs: [
      'Bigger buffers — fill long fat pipes, but use memory per connection and can add bufferbloat.',
      'BBR — less sensitive to random loss, but can be unfair against CUBIC flows.',
      'Parallel streams — immediate win, but bypasses fairness expectations and complicates the app.',
    ],
    answer:
      'This is a **long fat network**. The **bandwidth-delay product** is 1 Gbps x 80 ms = **10 MB**, so TCP needs about 10 MB unacknowledged in flight to fill the pipe. Throughput is capped at **window / RTT**. With a default 64 KB window that is only about 6.5 Mbps, and even a few hundred KB gives about 40 Mbps, so 50 Mbps points to an undersized window.\n\nFlow control (the receiver window) and congestion control (the **cwnd**) both limit the sender; the smaller wins. I would check `sysctl net.ipv4.tcp_rmem tcp_wmem` and that **window scaling** is on. I would then look at `ss -ti` during the transfer to see cwnd, rtt and retransmits.\n\nEven 0.01% loss matters: loss-based algorithms such as **CUBIC** halve cwnd, and at 80 ms RTT recovering takes many round trips. That explains why 16 parallel streams do so much better, since each has its own window.\n\nFixes:\n- raise `tcp_rmem`/`tcp_wmem` maxima to 16-32 MB;\n- try **BBR**, which paces by bandwidth and RTT rather than loss;\n- use parallel streams in the backup tool.\n\nI would re-measure with a single `iperf3` stream before and after.',
    followUps: [
      'What is bufferbloat and how does it interact with large buffers?',
      'How does slow start behave at the beginning of a short transfer?',
    ],
    mistakes: [
      'Blaming the ISP before checking the window and buffer sizes.',
      'Ignoring that the receive window and cwnd are separate limits.',
    ],
  },

  // ───────────── 6. Application ─────────────
  {
    id: 'iv-net-dns-intermittent',
    chapter: 'application',
    lesson: 'dns',
    title: 'Intermittent "site not found" after a migration',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'You moved api.example.com to a new IP an hour ago, updating the A record (TTL was 86400). Some users reach the new server, some still hit the old one, and a few get "server not found" errors. How do you investigate and how could this have been avoided?',
    clarify: [
      'What was the TTL at the time of the change?',
      'Do the failing users share an ISP or resolver?',
      'Is the old server still running?',
      'Are there multiple authoritative name servers, in sync?',
    ],
    hints: [
      'Who caches a DNS answer, and for how long?',
      'Compare answers from several resolvers.',
      'Is every authoritative server returning the same record?',
    ],
    approach: [
      'Understand: resolvers cache by TTL, so those that cached the old A record keep it for up to 24 h.',
      'Query authoritative servers directly: `dig +norec api.example.com @ns1.example.com` and ns2; compare.',
      'Query public resolvers: `dig api.example.com @8.8.8.8` and `@1.1.1.1`; read the remaining TTL.',
      'If an authoritative server disagrees, fix the zone sync (serial number, zone transfer).',
      'For "not found", check for a missing record or NXDOMAIN caching (negative TTL from the SOA).',
      'Mitigate: keep the old server serving/proxying until TTL expiry; next time lower TTL to 60 s a day ahead.',
    ],
    tradeoffs: [
      'Low TTL — fast cutovers, but more query load and a dependency on DNS availability.',
      'Long TTL — fewer queries and better resilience, but slow changes.',
      'Keeping the old server as a proxy — zero downtime, but an extra service to run during migration.',
    ],
    answer:
      'This is classic **DNS caching**. Resolvers store the answer for the record’s **TTL**. Because the TTL was **86400 seconds**, any resolver that looked it up in the last day will keep returning the old IP, which explains the split between users.\n\nTo investigate I would ask the **authoritative servers** directly, bypassing caches: `dig +norec api.example.com @ns1.example.com`, and again for every NS. They must all return the new IP; if one is stale, the zone **serial** or zone transfer failed. Then I would query public resolvers (`@8.8.8.8`, `@1.1.1.1`) and read the remaining TTL in the answer to see how long the stale data lives.\n\nThe "server not found" users may have hit a resolver caching a **negative response** (NXDOMAIN, cached per the SOA minimum) or an out-of-sync authoritative server.\n\nShort term, I keep the old server alive or proxying traffic until the TTL expires. For next time, I **lower the TTL to 60 seconds** at least one old-TTL period before the change, migrate, then raise it again. The trade-off is more query load while it is low.',
    followUps: [
      'How does a recursive resolver walk root, TLD and authoritative servers?',
      'Why can you not set a CNAME at the zone apex?',
    ],
    mistakes: [
      'Telling users to flush their cache as the main fix.',
      'Lowering the TTL only at cutover time, which is too late.',
    ],
  },
  {
    id: 'iv-net-http-versions',
    chapter: 'application',
    lesson: 'http-versions',
    title: 'Why HTTP/3 helps on mobile networks',
    kind: 'conceptual',
    difficulty: 'Advanced',
    minutes: 8,
    prompt:
      'Your product team asks if enabling HTTP/3 is worth it. Your users are mostly on mobile networks with about 2% packet loss and frequently switch between Wi-Fi and cellular. Explain the differences between HTTP/1.1, HTTP/2 and HTTP/3 and recommend.',
    clarify: [
      'How many requests does a typical page or API session make?',
      'Is there a CDN or proxy that already supports QUIC?',
      'Are UDP/443 packets blocked by some enterprise networks?',
      'What is the cost of extra CPU for QUIC on the server side?',
    ],
    hints: [
      'What does one lost packet do to other requests sharing a TCP connection?',
      'What identifies a TCP connection, and what happens when your IP changes?',
      'How many round trips does connection setup cost with TLS 1.3?',
    ],
    approach: [
      'HTTP/1.1: one request at a time per connection, so browsers open ~6; head-of-line blocking at the HTTP level.',
      'HTTP/2: multiplexes many streams on one TCP connection, with header compression; but a single lost packet blocks all streams (TCP head-of-line).',
      'HTTP/3: runs over QUIC on UDP; streams are independent, so loss blocks only that stream.',
      'QUIC merges transport and TLS 1.3: 1 RTT handshake, 0-RTT on resumption.',
      'Connection IDs let a session survive an IP change (Wi-Fi to cellular migration).',
      'Recommend enabling H3 at the CDN with fallback to H2, and measure real user metrics.',
    ],
    tradeoffs: [
      'HTTP/3 — handles loss and mobility well, but UDP can be blocked and uses more CPU.',
      'HTTP/2 — mature and universal, but TCP head-of-line blocking hurts at 2% loss.',
      '0-RTT resumption — saves a round trip, but is replayable so only for idempotent requests.',
    ],
    answer:
      '**HTTP/1.1** handles one request at a time per connection, so browsers open about six. **HTTP/2** fixes that by **multiplexing** many streams over one TCP connection and compressing headers (HPACK). But all those streams share a single TCP byte stream, so on a lossy link one lost packet stalls **every** stream until it is retransmitted: **TCP head-of-line blocking**.\n\n**HTTP/3** runs over **QUIC**, built on UDP. Streams are independent at the transport layer, so a lost packet delays only its own stream. QUIC also folds in **TLS 1.3**, giving a 1-RTT handshake and **0-RTT** for returning clients, and uses **connection IDs** rather than the IP and port tuple, so a phone moving from Wi-Fi to cellular keeps its connection.\n\nWith 2% loss and mobility, HTTP/3 is a good fit. I would recommend enabling it at the **CDN** and advertising it with `Alt-Svc`, with automatic **fallback to HTTP/2** since some networks block **UDP 443**. The costs are higher CPU on the server and the replay risk of 0-RTT, so I would restrict it to idempotent requests. Then I would compare real-user page load and error rates before and after.',
    followUps: [
      'Why did QUIC choose UDP rather than a new IP protocol?',
      'How does HTTP/2 server push differ from preload hints, and why is push rarely used?',
    ],
    mistakes: [
      'Saying HTTP/3 is always faster, ignoring UDP blocking and CPU cost.',
      'Thinking HTTP/2 removed all head-of-line blocking.',
    ],
  },

  // ───────────── 7. Security ─────────────
  {
    id: 'iv-net-tls-handshake-fail',
    chapter: 'security',
    lesson: 'tls-handshake',
    title: 'Certificate errors only for some clients',
    kind: 'debug',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'After renewing the certificate for shop.example.com, desktop browsers work, but an Android app and some `curl` clients fail with "unable to verify the first certificate". The cert is valid for 90 days. What is wrong, and how do you check it?',
    clarify: [
      'Did the renewal include the intermediate certificate in the server config?',
      'Which TLS versions and ciphers does the server allow?',
      'Does the hostname match the SAN list?',
      'Do failing clients have an old trust store?',
    ],
    hints: [
      'Browsers can fetch missing intermediates; many other clients cannot.',
      'The server must send the whole chain except the root.',
      'Use openssl to see what the server really sends.',
    ],
    approach: [
      'Recall chain of trust: leaf, intermediate(s), root in client trust store.',
      'Run `openssl s_client -connect shop.example.com:443 -servername shop.example.com -showcerts`.',
      'Count certificates sent; if only the leaf, the intermediate is missing.',
      'Explain why browsers work: they cache or fetch intermediates through AIA; apps and curl do not.',
      'Also check SAN matches the host, notBefore/notAfter dates, and SNI is sent.',
      'Fix: serve the full-chain file (leaf + intermediates) and re-test with SSL Labs and openssl; automate renewals.',
    ],
    tradeoffs: [
      'Serving the full chain — works everywhere, but slightly larger handshake.',
      'Relying on AIA fetching — smaller config, but breaks non-browser clients.',
      'Certificate pinning in the app — stronger security, but breaks on every renewal unless planned.',
    ],
    answer:
      'TLS authenticates the server with a **chain of trust**: the **leaf** certificate is signed by an **intermediate**, which is signed by a **root** already in the client’s trust store. The server must send the leaf plus all intermediates. The classic mistake after renewal is installing only the leaf.\n\nDesktop browsers hide the mistake because they cache intermediates or fetch them via the **AIA** extension. Android apps and `curl` do not, so they report "unable to verify the first certificate".\n\nI would confirm with `openssl s_client -connect shop.example.com:443 -servername shop.example.com -showcerts` and count the certificates sent. If there is only one, the intermediate is missing. While I am there I would verify the **SAN** includes the hostname, the validity dates, that **SNI** is being sent, and the supported **TLS version** (1.2 or 1.3).\n\nThe fix is to configure the **full-chain** bundle (for nginx, `ssl_certificate fullchain.pem`) and retest with openssl and an external scanner. To prevent a repeat, I would **automate renewal** (ACME) and add expiry monitoring. If the app uses **certificate pinning**, I would pin the intermediate or public key and plan rotation.',
    followUps: [
      'What does the TLS 1.3 handshake look like compared with 1.2?',
      'What is the difference between SNI and the certificate’s CN/SAN?',
    ],
    mistakes: [
      'Re-issuing the certificate repeatedly instead of inspecting the chain.',
      'Telling users to "ignore the warning" or disabling verification in the client.',
    ],
  },
  {
    id: 'iv-net-ddos-response',
    chapter: 'security',
    lesson: 'common-attacks',
    title: 'Your site is under a volumetric attack',
    kind: 'scenario',
    difficulty: 'Advanced',
    minutes: 10,
    prompt:
      'At 14:00 your 10 Gbps uplink saturates; the web tier is unreachable. Flow data show 8 Gbps of UDP from thousands of source IPs to port 53 of your DNS server, plus a SYN rate of 400k/s to the web tier. Describe your incident response and the architecture that prevents repeats.',
    clarify: [
      'Is the traffic reflected/amplified or from a botnet?',
      'Do we have an upstream scrubbing service or ISP help?',
      'Which services must stay up, and which can be shed?',
      'Is the origin IP publicly known?',
    ],
    hints: [
      'Filtering on your own link is too late once the link is full.',
      'Why are DNS replies good for amplification?',
      'Think layers of defence: edge, transport, application.',
    ],
    approach: [
      'Identify: UDP/53 flood from many sources looks like reflection (spoofed source) or a botnet; the SYN flood is a separate attack on the transport layer.',
      'Engage upstream: call the ISP for RTBH/flowspec or enable a scrubbing/DDoS provider, since a saturated link cannot be filtered locally.',
      'Quick wins: close open resolvers (`recursion no` for external), rate limit responses (RRL), enable SYN cookies.',
      'Move web behind a CDN/WAF so the origin IP is hidden and attacks are absorbed by anycast capacity.',
      'Restrict the origin to accept traffic only from CDN ranges; shed non-critical services.',
      'Afterwards: postmortem, BCP38 egress filtering awareness, runbooks, and autoscale/alerts on pps and bps.',
    ],
    tradeoffs: [
      'Scrubbing service — absorbs terabits, but adds latency, cost and a third party in the path.',
      'RTBH blackholing — stops the flood immediately, but also drops the target’s legitimate traffic.',
      'Rate limiting — cheap and local, but ineffective once the pipe is full.',
    ],
    answer:
      'First I recognise that there are two attacks. The **UDP/53 flood** from thousands of sources looks like a **reflection/amplification** attack or a botnet; at 8 Gbps it has **saturated the uplink**, so nothing I do on my own firewall helps because the packets already used the bandwidth. The **SYN flood** is a transport-layer attack on connection state.\n\nImmediate response:\n- call the **ISP** for upstream filtering (**flowspec**) or **RTBH** for a specific victim IP, and activate a **scrubbing** provider by BGP re-route;\n- make sure our DNS is not an open resolver (`recursion` off for outsiders) and enable **response rate limiting**;\n- turn on **SYN cookies** on the web tier and apply connection limits.\n\nStructurally, I would put the web tier behind a **CDN/WAF** with **anycast** capacity, hide the origin IP and allow only CDN ranges to reach it. DNS moves to a managed anycast provider. I would add **bps and pps alerts** and a runbook.\n\nThe trade-off: scrubbing and CDN cost money and add a dependency, and blackholing sacrifices the victim IP to save everything else. Afterwards I run a post-incident review.',
    followUps: [
      'Why does BCP38 / uRPF matter for reflection attacks?',
      'How do you tell a flash crowd from an application-layer DDoS?',
    ],
    mistakes: [
      'Trying to block IPs on the host firewall while the link is saturated.',
      'Ignoring that the origin IP can be discovered and attacked directly.',
    ],
  },

  // ───────────── 8. Putting It Together ─────────────
  {
    id: 'iv-net-type-a-url',
    chapter: 'together',
    lesson: 'type-a-url',
    title: 'What happens when you type a URL?',
    kind: 'conceptual',
    difficulty: 'Intermediate',
    minutes: 8,
    prompt:
      'Classic question, with a twist: you are on a new laptop on corporate Wi-Fi, you type https://www.example.com and press Enter. Describe every network step until the first pixel, including what is cached, and where each step can fail.',
    clarify: [
      'Is a proxy configured, or is the traffic direct?',
      'Is the laptop already connected with an IP lease?',
      'Is the site behind a CDN?',
      'Are we assuming HTTP/2 over TLS 1.3?',
    ],
    hints: [
      'Start from the local caches before any packet leaves.',
      'Remember the local-link step (ARP) before the first off-subnet packet.',
      'Count the round trips before the first byte of HTML.',
    ],
    approach: [
      'Browser parses URL, checks caches (HSTS, DNS cache, hosts file, connection pool).',
      'DNS: ask the configured resolver (from DHCP) for A/AAAA; the recursive resolver walks root, TLD, authoritative.',
      'ARP for the default gateway (off-subnet), then the packet goes via NAT to the Internet.',
      'TCP 3-way handshake to port 443 (1 RTT); with HTTP/3, QUIC instead.',
      'TLS 1.3 handshake (1 RTT): certificate verification, key exchange.',
      'HTTP GET /, the server (or CDN edge) responds; the browser parses HTML and fetches sub-resources, rendering the first pixel.',
    ],
    tradeoffs: [
      'CDN edge — fewer RTTs and close to the user, but cache and consistency concerns.',
      'Connection reuse / 0-RTT — skips handshake cost, but needs session state and replay care.',
      'Prefetching DNS/preconnect — faster perceived load, but wasted work if unused.',
    ],
    answer:
      'The browser first checks local state: the **HSTS** list (force HTTPS), its **DNS cache**, the hosts file and any open connection to that origin.\n\nIf it needs a lookup, it asks the **recursive resolver** that **DHCP** gave us for the A/AAAA record; on a miss the resolver walks **root, TLD, then authoritative** servers and caches the result by TTL.\n\nThe destination is off-subnet, so the laptop uses **ARP** to find the **gateway’s MAC**, sends the frame, and the router performs **NAT** and forwards it hop by hop.\n\nThen: the **TCP 3-way handshake** to port 443 (1 RTT), then the **TLS 1.3 handshake** (1 RTT) where the server proves its identity with a certificate chain and both sides derive keys. With HTTP/3, QUIC merges those two.\n\nThe browser sends `GET /` inside the encrypted channel. A **CDN edge** or load balancer answers; the browser parses the HTML, fetches CSS, JS and images over multiplexed streams, and paints.\n\nFailure points: DNS (NXDOMAIN or stale), gateway/ARP, firewall on 443, TLS certificate, and the server. I can test each with `dig`, `ping`, `nc`, `openssl s_client` and `curl -v`.',
    followUps: [
      'Which of these steps disappear on the second visit?',
      'How does a forward proxy change the sequence?',
    ],
    mistakes: [
      'Skipping DNS or the TCP/TLS handshakes entirely.',
      'Forgetting ARP and the default gateway for off-subnet traffic.',
    ],
  },
  {
    id: 'iv-net-latency-spike-triage',
    chapter: 'together',
    lesson: 'troubleshooting-toolkit',
    title: 'Checkout page randomly takes 8 seconds',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'Customers report that checkout intermittently takes 8+ seconds, about 3% of requests, since Tuesday. Median latency is normal at 200 ms. The app is behind a load balancer with 6 backends in two zones. Describe how you would find the cause using networking tools and metrics.',
    clarify: [
      'Is the slowness tied to a specific backend, zone, or client network?',
      'What does the time breakdown show: DNS, connect, TLS, first byte, transfer?',
      'Did anything change on Tuesday (deploy, certificate, DNS, firewall)?',
      'Is the delay a round multiple such as 1 s, 3 s or 5 s?',
    ],
    hints: [
      'Intermittent plus round-number delays often means a timeout and retry.',
      'Break one request into phases and see where the time goes.',
      'Compare slow and fast requests by backend.',
    ],
    approach: [
      'Quantify: percentiles (p50 vs p99) and the shape of the latency histogram: a cluster near 1 s, 3 s or 8 s signals timeouts/retries (SYN retransmit 1 s, DNS 5 s).',
      'Phase breakdown: `curl -w "dns:%{time_namelookup} conn:%{time_connect} tls:%{time_appconnect} ttfb:%{time_starttransfer}\\n"` in a loop.',
      'Correlate by backend/zone using LB logs (upstream address, upstream_response_time).',
      'If connect is slow: `ss -ti`/`nstat` for retransmits, listen overflows, conntrack table full (`dmesg | grep conntrack`).',
      'If DNS is slow: check resolver timeouts, one bad nameserver in `/etc/resolv.conf` causing a 5 s timeout.',
      'Capture with `tcpdump` on a slow backend, confirm with the data, fix and watch the p99.',
    ],
    tradeoffs: [
      'Packet capture — definitive evidence, but heavy and privacy-sensitive.',
      'Metrics and tracing — always on and cheap, but may not show network-level drops.',
      'Synthetic probes per backend — isolates the bad node quickly, but adds probe load.',
    ],
    answer:
      'I would start with the data, not the tools. A median of 200 ms with 3% at **8 seconds** is a **tail** problem, and the delays are suspiciously round, which smells of **timeouts and retries**: a lost SYN retransmits after **1 s**, a DNS query that times out takes **5 s**, an RTO can add 200 ms to 3 s.\n\nStep one: break a request into phases with `curl -w` (**namelookup, connect, appconnect, starttransfer**) in a loop against the public name and against each backend directly. Whichever phase balloons tells me the layer.\n\nStep two: correlate by **backend and zone** using the load balancer logs (`upstream_addr`, `upstream_response_time`). If one node is the culprit, I check it: `ss -s`, `nstat -az` for retransmits and listen overflows, `dmesg` for **conntrack: table full** drops, and CPU steal.\n\nIf the slow phase is DNS, I look at `/etc/resolv.conf`: a dead first nameserver adds a 5-second timeout.\n\nIf needed I take a `tcpdump` on the slow backend and look for retransmissions or resets. Then I fix (raise conntrack limit, remove the bad resolver, replace the node) and watch the **p99** to confirm.',
    followUps: [
      'How would distributed tracing complement packet captures here?',
      'What would a change in only one zone suggest?',
    ],
    mistakes: [
      'Looking only at averages or medians.',
      'Capturing traffic everywhere before narrowing by phase and backend.',
    ],
  },

  // ───────────── 9. Performance & Scale ─────────────
  {
    id: 'iv-net-lb-design',
    chapter: 'scale',
    lesson: 'load-balancers',
    title: 'Design the load balancing for 50k requests per second',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'Design the traffic entry for a web app expected to serve 50,000 requests/s at peak, with 20 stateless API servers, WebSocket chat connections and a requirement for zero-downtime deploys. Choose between L4 and L7 balancing, algorithms, health checks and how to avoid a single point of failure.',
    clarify: [
      'Do we need TLS termination, path-based routing or header inspection?',
      'Are sessions sticky, or is state in a shared store?',
      'How long do WebSocket connections live?',
      'Single region or multi-region?',
    ],
    hints: [
      'What does an L4 balancer see versus an L7 one?',
      'The load balancer itself must not be a single point of failure.',
      'Long-lived connections distribute load differently from short requests.',
    ],
    approach: [
      'Layer: L4 (TCP) for raw speed and WebSocket passthrough; L7 (HTTP) for routing by path/host, TLS termination, retries, header rewriting.',
      'Typical design: anycast or DNS to a pair of L4 LBs, which feed a fleet of L7 proxies (nginx/Envoy), which feed the backends.',
      'Algorithm: least-connections or least-request for variable cost; consistent hashing only where affinity helps caching; round-robin as a baseline.',
      'Health checks: active (`/healthz` every few seconds) and passive (eject on 5xx), plus connection draining on deploys.',
      'WebSockets: use least-connections, raise idle timeouts, and rebalance on deploy by graceful close with reconnect backoff.',
      'Redundancy: active-active across zones with VRRP/anycast; capacity-plan N+1.',
    ],
    tradeoffs: [
      'L4 balancing — very high throughput and simple, but no HTTP awareness.',
      'L7 balancing — smart routing, TLS and observability, but more CPU and added latency.',
      'Sticky sessions — simple stateful apps, but uneven load and trouble when a node dies.',
    ],
    answer:
      'I would use **two tiers**. At the edge, a pair (or more) of **L4 load balancers** behind **anycast** or DNS, which forward TCP quickly and do not care about HTTP. Behind them, a fleet of **L7 proxies** such as Envoy or nginx that terminate **TLS**, route by host and path, retry idempotent requests and emit metrics. 50k requests per second is easily handled by a handful of L7 nodes, so I plan **N+1** capacity per zone.\n\nFor the algorithm I use **least-requests** (or least-connections) because request cost varies; round-robin would be my baseline. For caches I would use **consistent hashing** so a node loss remaps only a small share of keys.\n\n**Health checks** are both **active** (`GET /healthz` every 2 s) and **passive** (eject a backend after consecutive 5xx). On deploys I use **connection draining**: mark the node out of rotation, let in-flight requests finish, then replace it.\n\n**WebSockets** are long-lived, so connections drift unevenly; I use least-connections, long idle timeouts, and on deploy close gracefully so clients **reconnect with jittered backoff**.\n\nNo single point of failure: LBs are **active-active across zones**. I keep servers stateless, with sessions in Redis rather than **sticky** routing.',
    followUps: [
      'How does the L4 balancer preserve the client IP (PROXY protocol, DSR)?',
      'What happens to in-flight requests when a backend fails mid-request?',
    ],
    mistakes: [
      'A single load balancer with no redundancy.',
      'Forgetting connection draining and WebSocket behaviour.',
    ],
  },
  {
    id: 'iv-net-cdn-cache-bug',
    chapter: 'scale',
    lesson: 'cdn-anycast',
    title: 'Users see other users’ personalised pages',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 9,
    prompt:
      'Right after you put your site behind a CDN, a few users report seeing another user’s name in the page header. The origin sends `Cache-Control: public, max-age=300` on every HTML response. How did this happen, how do you stop it right now, and how do you fix it properly?',
    clarify: [
      'Does the HTML contain per-user content, or is it fetched by API?',
      'What is in the CDN’s cache key (URL only, or cookies/headers)?',
      'Are authenticated and anonymous pages on the same URLs?',
      'Can we purge by URL, tag or everything?',
    ],
    hints: [
      'A shared cache serves the stored object to anyone with the same cache key.',
      'What do `private`, `no-store` and `Vary` each tell a cache?',
      'Think about the emergency lever first, then the real fix.',
    ],
    approach: [
      'Explain: the CDN cached a personalised response under a URL-only key and replayed it to others for 300 s.',
      'Contain now: purge the affected paths (or all), and set the CDN to bypass cache for requests with session cookies.',
      'Proper fix: personalised responses get `Cache-Control: private, no-store`; only truly public content gets `public`.',
      'Alternatively split: cache a static shell and fetch user-specific data via an authenticated API (uncached).',
      'Use `Vary` or key on a header only when variants are few; avoid keying on session cookies (cache fragmentation).',
      'Add tests and monitoring: check `Age`/`X-Cache` headers, and a CI test that authenticated responses are not cacheable.',
    ],
    tradeoffs: [
      'no-store on personalised pages — safe, but the CDN cannot help with those requests.',
      'Cache static shell plus API call — keeps CDN benefit, but adds a client-side round trip.',
      'Vary: Cookie — correct, but destroys the hit ratio because each cookie value is a variant.',
    ],
    answer:
      'This is a **cache-key** problem. The CDN is a **shared cache**: it stores a response under a key, usually the URL, and serves it to anyone who asks for that key. Our origin marked personalised HTML as `public, max-age=300`, so the edge saved one user’s page and served it to others for five minutes. This is also a privacy incident.\n\n**Contain now:** purge the affected paths (or everything), and add an edge rule to **bypass cache** when a session cookie or `Authorization` header is present.\n\n**Proper fix:** any response that depends on the user must say `Cache-Control: private, no-store` so shared caches never keep it. Only genuinely public responses keep `public` plus a TTL. Better, restructure: cache a **static HTML shell** and load the user-specific bits through an authenticated API call that is uncached.\n\nI would avoid `Vary: Cookie` because each cookie value becomes its own variant and the **hit ratio** collapses.\n\nFinally, I add a CI check that logged-in responses carry `no-store`, and monitor the `Age` and `X-Cache` headers. I would also notify security about the exposure.',
    followUps: [
      'How does anycast route a user to the nearest edge?',
      'What is stale-while-revalidate and when is it useful?',
    ],
    mistakes: [
      'Only purging the cache without fixing the headers.',
      'Keying the cache on session cookies to "fix" it.',
    ],
  },

  // ───────────── 10. Cloud & Modern Networking ─────────────
  {
    id: 'iv-net-vpc-design',
    chapter: 'cloud',
    lesson: 'vpc-networking',
    title: 'Design a three-tier VPC',
    kind: 'design',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'Design the VPC network for a web app: public load balancer, app servers, a database, across two availability zones. The app servers must call an external payment API, the database must never be reachable from the Internet, and you must later connect to an on-prem network at 10.50.0.0/16.',
    clarify: [
      'Which CIDR range avoids overlap with on-prem and other VPCs?',
      'How much traffic leaves to the Internet (NAT cost)?',
      'Do we need private access to cloud services (object storage)?',
      'What are the compliance needs for isolation?',
    ],
    hints: [
      'Public versus private subnet is decided by the route table, not the name.',
      'Outbound-only access needs something stateful in a public subnet.',
      'Choose CIDRs now with future peering in mind.',
    ],
    approach: [
      'CIDR: choose 10.10.0.0/16, non-overlapping with 10.50.0.0/16 so VPN/peering works later.',
      'Subnets per AZ: public /24 (LB, NAT), private app /23, private data /24; same layout in two AZs.',
      'Routing: public subnets route 0.0.0.0/0 to the internet gateway; private app subnets route 0.0.0.0/0 to a NAT gateway (one per AZ); data subnets have no default route.',
      'Security: security groups (stateful) chain LB to app to DB by SG reference; NACLs as a coarse backstop.',
      'Private access: VPC endpoints for object storage to avoid NAT cost and Internet exposure.',
      'Hybrid: VPN or Direct Connect via a virtual gateway/transit gateway with route propagation for 10.50.0.0/16.',
    ],
    tradeoffs: [
      'One NAT gateway per AZ — resilient, but costs more than a shared one.',
      'Security groups by reference — tight and readable, but need disciplined naming/tagging.',
      'VPC endpoints — cheaper and more private for cloud services, but one per service to manage.',
    ],
    answer:
      'I start with the **CIDR**: `10.10.0.0/16`, deliberately **not overlapping** the on-prem `10.50.0.0/16`, because overlapping ranges cannot be routed or peered later.\n\nIn each of two **availability zones** I create three subnets: **public** (load balancer, NAT gateway), **private app**, and **private data**. What makes a subnet public is its **route table**: public subnets send `0.0.0.0/0` to an **internet gateway**; the app subnets send it to a **NAT gateway** so they can reach the payment API but nobody can initiate a connection in; the data subnets have **no default route** at all, so the database cannot reach or be reached from the Internet.\n\nFor access control I use stateful **security groups** chained by reference: Internet to LB on 443, LB to app on 8080, app to DB on 5432. **NACLs** stay as a coarse backstop.\n\nI add **VPC endpoints** for object storage so that traffic stays off the NAT. For on-prem, a **Site-to-Site VPN** or Direct Connect to a transit gateway with route propagation.\n\nI deploy **one NAT per AZ** so one zone failing does not break egress, accepting the extra cost.',
    followUps: [
      'How does VPC peering differ from a transit gateway, and is peering transitive?',
      'How would you debug a security group versus NACL block?',
    ],
    mistakes: [
      'Choosing a CIDR that overlaps with on-prem.',
      'Putting the database in a public subnet and relying on a security group alone.',
    ],
  },
  {
    id: 'iv-net-k8s-service-unreachable',
    chapter: 'cloud',
    lesson: 'container-k8s-networking',
    title: 'Pod cannot reach a Service in Kubernetes',
    kind: 'debug',
    difficulty: 'Advanced',
    minutes: 12,
    prompt:
      'In Kubernetes, a frontend pod gets "connection refused / timed out" calling `http://orders:8080`. Pods run, and `kubectl get svc orders` shows ClusterIP 10.96.12.5. Describe, in order, how you troubleshoot the path from pod to pod.',
    clarify: [
      'Same namespace, or do we need `orders.<ns>.svc.cluster.local`?',
      'Does `kubectl get endpoints orders` list any addresses?',
      'Is a NetworkPolicy applied to the namespace?',
      'What CNI is in use?',
    ],
    hints: [
      'A Service selects pods by label; what if nothing matches?',
      'Separate name resolution from connectivity.',
      'Compare Service port with targetPort and the container’s listen port.',
    ],
    approach: [
      'DNS: from the pod, `nslookup orders` (CoreDNS); confirm it returns 10.96.12.5.',
      'Endpoints: `kubectl get endpoints orders`; empty means the selector does not match pod labels or pods are not Ready.',
      'Ports: check Service `port` vs `targetPort` vs the container’s actual listen port and bind address (0.0.0.0, not 127.0.0.1).',
      'Direct pod test: curl the pod IP:8080 from the frontend; if that works but the Service fails, the issue is kube-proxy/iptables/IPVS.',
      'Policy: `kubectl get networkpolicy`; a default-deny can block ingress to orders.',
      'Node level: check kube-proxy and CNI health, and `iptables -t nat -S | grep orders` or `ipvsadm -Ln`.',
    ],
    tradeoffs: [
      'iptables mode kube-proxy — simple and widely used, but rule updates and lookups scale poorly with thousands of Services.',
      'IPVS or eBPF dataplane — better scalability and performance, but more complex to operate.',
      'Default-deny NetworkPolicy — strong isolation, but easy to break things without explicit allow rules.',
    ],
    answer:
      'I follow the packet path and test each hop. First, **name resolution**: from the frontend pod I run `nslookup orders` to check **CoreDNS** returns the ClusterIP; if the pod is in another namespace I need `orders.<ns>.svc.cluster.local`.\n\nSecond, the **Service-to-pod mapping**: `kubectl get endpoints orders`. A Service is just a virtual IP; the real targets are **endpoints**, chosen by the label **selector** and only if the pods are **Ready**. An empty list means a label mismatch or failing readiness probe. I also verify `port` versus `targetPort`, and that the app listens on `0.0.0.0`, not `127.0.0.1`.\n\nThird, I bypass the Service: `curl <podIP>:8080` from the frontend. If that works, the pod network is fine and the fault is in **kube-proxy** rules (iptables or IPVS DNAT); I check `iptables -t nat -S` for the Service chain and that kube-proxy is running on that node. If direct pod access fails too, I suspect a **NetworkPolicy** (`kubectl get networkpolicy`, especially default-deny) or the **CNI** (pod-to-pod across nodes, overlay MTU).\n\n"Refused" means something answered with a reset, usually a wrong port; "timed out" means dropped packets, usually policy or routing.',
    followUps: [
      'How does a ClusterIP get translated to a pod IP, and what role does conntrack play?',
      'What is the difference between ClusterIP, NodePort and LoadBalancer?',
    ],
    mistakes: [
      'Restarting pods before checking endpoints and labels.',
      'Testing only through the Service and never directly against a pod IP.',
    ],
  },
];

export default scenarios;
