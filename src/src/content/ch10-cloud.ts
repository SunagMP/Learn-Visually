import type { Chapter, Lesson } from './types';

/* ───────────────────────── Lesson: VPC networking ───────────────────────── */
const vpcZones = {
  vpc: { label: 'VPC 10.0.0.0/16', x: 140, y: 165, w: 480, h: 265, tone: 'req' as const },
  pub: { label: 'Public 10.0.1.0/24', x: 262, y: 180, w: 160, h: 245, tone: 'ok' as const },
  priv: { label: 'Private 10.0.11.0/24', x: 442, y: 180, w: 160, h: 245, tone: 'ctrl' as const },
  peer: { label: 'VPC B 10.1.0.0/16', x: 632, y: 180, w: 128, h: 110, tone: 'data' as const },
};

const vpcNetworking: Lesson = {
  id: 'vpc-networking',
  title: 'VPC Networking',
  minutes: 15,
  level: 'Advanced',
  summary: 'A VPC is your own private network in the cloud. You build its streets, gates and guards with a few commands instead of cables.',
  bigIdea: 'A VPC is like a gated neighbourhood you design yourself: you choose the streets, which ones have a gate to the main road, and where the guards stand.',
  learn: [
    'How to pick an address range for your VPC and split it into subnets',
    'What makes a subnet public or private: its route table',
    'How an internet gateway and a NAT gateway are different',
    'Security groups (guards that remember) vs network ACLs (guards that don’t)',
    'How peering and private endpoints connect networks without using the Internet',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'inet', kind: 'cloud', x: 70, y: 290, label: 'Internet', info: 'Everything outside your VPC.' },
      { id: 'igw', kind: 'router', x: 200, y: 290, label: 'Internet GW', sub: 'igw-0a1', info: 'Horizontally scaled gateway that connects the VPC to the Internet and does 1:1 NAT for public IPs.' },
      { id: 'lb', kind: 'lb', x: 340, y: 230, label: 'Load balancer', sub: '10.0.1.10', info: 'Lives in the public subnet; the only thing users can reach directly.' },
      { id: 'nat', kind: 'router', x: 340, y: 350, label: 'NAT gateway', sub: '10.0.1.20', info: 'Lets private instances start outbound connections (updates, APIs) while blocking inbound ones.' },
      { id: 'app', kind: 'server', x: 520, y: 230, label: 'App server', sub: '10.0.11.5', info: 'Private subnet: no public IP, no route from the Internet.' },
      { id: 'db', kind: 'db', x: 520, y: 350, label: 'Database', sub: '10.0.11.8', info: 'Private subnet, reachable only from the app servers’ security group.' },
      { id: 'peer', kind: 'cloud', x: 690, y: 230, label: 'Peered VPC', sub: '10.1.0.0/16', info: 'Another VPC (maybe another team or account) connected by VPC peering.' },
      { id: 's3', kind: 'server', x: 690, y: 350, label: 'Object storage', sub: 'private endpoint', info: 'A managed service (S3, Azure Blob Storage, Google Cloud Storage) reached through a private endpoint instead of the Internet.' },
    ],
    links: [
      { from: 'inet', to: 'igw' },
      { from: 'igw', to: 'lb' },
      { from: 'igw', to: 'nat' },
      { from: 'lb', to: 'app' },
      { from: 'app', to: 'db' },
      { from: 'app', to: 'nat', dashed: true },
      { from: 'app', to: 'peer', dashed: true, label: 'peering' },
      { from: 'app', to: 's3', dashed: true },
    ],
  },
  steps: [
    {
      label: 'CIDR',
      tag: 'problem',
      title: 'Your own private network',
      body: 'In the cloud you don’t plug in real cables. You type a command and get a **VPC** (a private network only you use). First you choose its **address range**, such as `10.0.0.0/16`, which holds about 65,000 addresses. Choose carefully, because it’s hard to change. Make sure it doesn’t clash with your office network, or with other VPCs you might join later.',
      analogy: 'Imagine designing a new gated neighbourhood. First you pick its house numbers. If they clash with the next neighbourhood’s, joining the two later gets very confusing.',
      deeper:
        'In the cloud you do not rack switches; you create a **VPC** (AWS, GCP) or **VNet** (Azure): an isolated virtual network with an address range you pick, such as `10.0.0.0/16` (65,536 addresses).\n\nPick carefully, because it is hard to change later. Use RFC 1918 space, make it big enough to grow, and make sure it **does not overlap** with your office network or other VPCs you may one day connect to.',
      callout: { kind: 'warn', text: 'If two networks use the same addresses, you usually can’t connect them later. This is the most common VPC mistake.' },
      scene: {
        hide: ['igw', 'lb', 'nat', 'app', 'db', 'peer', 's3'],
        zones: [vpcZones.vpc],
        tables: [
          {
            title: 'Address plan',
            cols: ['Range', 'Use', 'Size'],
            rows: [
              ['10.0.0.0/16', 'VPC', '65,536'],
              ['10.0.1.0/24', 'public, AZ a', '251 usable'],
              ['10.0.11.0/24', 'private, AZ a', '251 usable'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Subnets',
      tag: 'concept',
      title: 'Streets in different places',
      body: 'Next you split the VPC into smaller pieces called **subnets**. Each subnet lives in one **AZ** (one data centre area in a region). To stay safe if one area has trouble, you build matching subnets in at least two. The cloud keeps a few addresses in each subnet for itself. We put public-facing things in a **public** subnet, and the app and database in a **private** one.',
      analogy: 'It’s like splitting your neighbourhood into streets. You build similar streets in two different areas, so a flood in one area doesn’t stop everything.',
      deeper:
        'Split the VPC into **subnets**. Each subnet sits in exactly one **AZ** (a separate data centre in the region), so for high availability you create a matching pair in at least two AZs.\n\nAWS reserves 5 addresses per subnet: `.0` network, `.1` VPC router, `.2` DNS, `.3` reserved and `.255` broadcast. A `/24` gives you 251 usable IPs, not 256.\n\nWe put the load balancer and NAT gateway in a **public** subnet, the app and database in a **private** one.',
      scene: {
        hide: ['igw', 'peer', 's3'],
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv],
        active: ['lb', 'nat', 'app', 'db'],
        packets: [{ path: ['lb', 'app', 'db'], label: 'local route', tone: 'ok' }],
      },
    },
    {
      label: 'IGW',
      tag: 'concept',
      title: 'Public means: a gate to the main road',
      body: 'A subnet isn’t public because of its name. It’s public because its **route table** (a list of directions for messages) says: “Anything going outside, send it to the **internet gateway**.” The internet gateway is the door between your VPC and the Internet. Every route table also has a “local” direction, so all your subnets can always reach each other.',
      analogy: 'A public street is one with a gate onto the main road. A sign saying “public” means nothing. The gate is what counts.',
      deeper:
        'A subnet is not public because of its name. It is public because its **route table** sends `0.0.0.0/0` (everything not local) to an **internet gateway**, and its resources have public IPs.\n\nThe gateway translates between the load balancer’s private `10.0.1.10` and its public address. Every route table also has the implicit `local` route, so all subnets in the VPC can reach each other.',
      callout: { kind: 'key', text: 'One line in the route table decides it: is there a route to the internet gateway? Yes means public. No means private.' },
      scene: {
        hide: ['peer', 's3'],
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv],
        active: ['igw', 'lb'],
        hot: ['inet-igw', 'igw-lb'],
        packets: [
          { path: ['inet', 'igw', 'lb'], label: 'HTTPS :443', tone: 'req' },
          { path: ['lb', 'igw', 'inet'], label: 'response', tone: 'res', delay: 2.6 },
        ],
        tables: [
          {
            title: 'Public route table',
            cols: ['Destination', 'Target'],
            rows: [
              ['10.0.0.0/16', 'local'],
              ['0.0.0.0/0', 'igw-0a1'],
            ],
            hi: [1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Private',
      tag: 'concept',
      title: 'Private streets have no way in',
      body: 'The private subnet has **no route** to the internet gateway, and its servers have no public address. So a stranger on the Internet simply can’t reach them. Visitors still use the app, but only **through** the load balancer in the public subnet, which passes their requests inside. This is a classic layout: a public front, a private app and private data.',
      analogy: 'Private streets have no gate to the main road. Visitors check in at the front building, and a helper there carries their messages to the houses inside.',
      deeper:
        'The private subnet’s route table has **no route to the internet gateway**, and its instances have no public IPs. A packet from the Internet addressed to `10.0.11.5` simply cannot get there: that address means nothing on the Internet.\n\nUsers still reach the app, but only **through** the load balancer, which forwards requests over the VPC’s local route. This is the classic three-tier layout: public edge, private app, private data.',
      scene: {
        hide: ['peer', 's3'],
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv],
        active: ['app', 'db'],
        packets: [
          { path: ['inet', 'igw'], label: '→ 10.0.11.5', tone: 'bad', lost: true },
          { path: ['inet', 'igw', 'lb', 'app'], label: 'via load balancer', tone: 'req', delay: 1.6 },
        ],
        notes: [{ at: 'app', text: 'no public IP,\nno route from outside', tone: 'ok', pos: 'right' }],
      },
    },
    {
      label: 'NAT',
      tag: 'technique',
      title: 'A one-way door out',
      body: 'Private servers still need to go out sometimes, for updates or to call other services. They send those trips to a **NAT gateway** (a helper that lets messages out and their replies back in). It sends each message using its own public address and remembers who asked. Replies come back in, but nobody outside can **start** a conversation. Your home router does the same trick.',
      analogy: 'It’s like a mail slot for the private street. Residents can post letters out and get replies back, but strangers can’t climb in through the slot.',
      deeper:
        'Private servers still need to reach out: OS updates, package registries, third-party APIs. Their route table sends `0.0.0.0/0` to a **NAT gateway** in the public subnet.\n\nThe NAT gateway rewrites the source to its own public IP, remembers the connection, and lets the replies back in. Nothing on the Internet can **start** a connection to the app server. It is the same trick your home router does.',
      callout: { kind: 'tip', text: 'NAT gateways cost money every hour and for every bit of data. Lots of traffic to cloud services is often cheaper through private endpoints (step 8).' },
      scene: {
        hide: ['peer', 's3'],
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv],
        active: ['nat', 'app'],
        hot: ['app-nat', 'igw-nat'],
        packets: [
          { path: ['app', 'nat', 'igw', 'inet'], label: 'apt update', tone: 'req' },
          { path: ['inet', 'igw', 'nat', 'app'], label: 'packages', tone: 'res', delay: 3.6 },
        ],
        tables: [
          {
            title: 'Private route table',
            cols: ['Destination', 'Target'],
            rows: [
              ['10.0.0.0/16', 'local'],
              ['0.0.0.0/0', 'nat-07b'],
            ],
            hi: [1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'SGs',
      tag: 'technique',
      title: 'A guard at every door',
      body: 'A **security group** is a **firewall** (a guard that decides what may pass) on each server. Its rules only say what is **allowed**. It also remembers: if a request was let in, its reply is let out automatically. Best of all, rules can name other groups, like “the database only accepts the app servers.” That keeps working even as app servers come and go.',
      analogy: 'Think of a guard at each house door with a guest list. The list can say “anyone wearing an app-team badge,” and the guard remembers who came in, so they can leave again.',
      deeper:
        'A **security group** is a firewall attached to each network interface. Rules are **allow-only**, and it is **stateful**: if a request is allowed in, its response is allowed out automatically.\n\nThe best feature: rules can reference **other security groups** instead of IPs. “The database accepts 5432 only from members of `app-sg`” keeps working as app servers scale up and down with new IPs.',
      scene: {
        hide: ['peer', 's3'],
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv],
        active: ['lb', 'app', 'db'],
        hot: ['lb-app', 'app-db'],
        packets: [
          { path: ['lb', 'app'], label: ':8080 from lb-sg', tone: 'ok' },
          { path: ['app', 'db'], label: ':5432 from app-sg', tone: 'ok', delay: 1.3 },
        ],
        tables: [
          {
            title: 'Security group inbound rules',
            cols: ['Group', 'Port', 'Source'],
            rows: [
              ['lb-sg', '443', '0.0.0.0/0'],
              ['app-sg', '8080', 'lb-sg'],
              ['db-sg', '5432', 'app-sg'],
            ],
            hi: [2],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'NACLs',
      tag: 'tradeoff',
      title: 'A guard at the street entrance',
      body: 'A **NACL** (network access control list) is a guard at the edge of a whole subnet. Unlike a security group, it **doesn’t remember** anyone. So you must also allow the replies back out, or they get stuck. Its rules are checked in order, and they can **block**, which helps shut out a bad range of addresses. Most teams leave NACLs open and use security groups.',
      analogy: 'This guard stands at the street entrance with a numbered checklist. They forget faces instantly, so you need one rule for coming in and another for going back out.',
      deeper:
        'A **NACL** filters traffic at the subnet boundary. Unlike a security group it is **stateless**: it does not remember connections, so you must allow the return traffic explicitly, usually the ephemeral ports `1024-65535`.\n\nRules are numbered, checked in order, and can **deny**, which makes NACLs useful for blocking a bad IP range across a whole subnet. Most teams leave NACLs at “allow all” and do the real work in security groups.',
      callout: { kind: 'warn', text: 'Forgot the rule that lets replies back out? Connections start, but answers never arrive, and everything just seems to hang.' },
      scene: {
        hide: ['peer', 's3'],
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv],
        active: ['app', 'db'],
        packets: [
          { path: ['lb', 'app'], label: 'request ok', tone: 'req' },
          { path: ['app', 'lb'], label: 'reply :52311', tone: 'bad', lost: true, delay: 1.3 },
        ],
        tables: [
          {
            title: 'SG vs NACL',
            cols: ['', 'Security group', 'NACL'],
            rows: [
              ['Applies to', 'interface', 'subnet'],
              ['State', 'stateful', 'stateless'],
              ['Rules', 'allow only', 'allow + deny, ordered'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Peering',
      tag: 'technique',
      title: 'Private tunnels and back doors',
      body: 'Sometimes two VPCs need to talk. **VPC peering** joins them privately, like one big network. Their addresses must not clash. And peering doesn’t pass along: if A joins B and B joins C, A still can’t reach C. A **private endpoint** gives a cloud service, like file storage, a private address inside your VPC. So your files never travel over the public Internet.',
      analogy: 'Peering is a private tunnel between two neighbourhoods. A private endpoint is like a shop opening a back door straight onto your street.',
      deeper:
        '- **VPC peering** connects two VPCs privately, as if one network. CIDRs must not overlap and peering is **not transitive**: A↔B and B↔C does not give A↔C. Many VPCs use a hub such as a **Transit Gateway** (AWS) or a hub VNet (Azure).\n- **Private endpoints** (AWS PrivateLink and gateway endpoints, Azure Private Link, GCP Private Service Connect) give a managed service a private IP inside your VPC, so traffic to storage or databases never crosses the Internet or the NAT gateway.',
      scene: {
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv, vpcZones.peer],
        active: ['peer', 's3', 'app'],
        hot: ['app-peer', 'app-s3'],
        packets: [
          { path: ['app', 'peer'], label: '→ 10.1.4.9', tone: 'req' },
          { path: ['app', 's3'], label: 'PUT backup.tar', tone: 'data', delay: 0.8 },
        ],
      },
    },
    {
      label: 'End to end',
      tag: 'example',
      title: 'One visit, start to finish',
      body: 'Let’s follow one visitor. Their request comes in through the **internet gateway**. The guards check it, and it reaches the **load balancer** in the public subnet. The load balancer passes it inside to the **app server**. The app asks the **database** and saves a file through the **private endpoint**. The answer goes back the same way. The app and database were never visible from outside.',
      analogy: 'A visitor enters at the main gate, checks in at the front desk, and a helper carries their message to the right house. The private houses never open their doors to the main road.',
      deeper:
        'A user opens the app. The request enters through the **internet gateway**, passes the NACL and `lb-sg`, and reaches the **load balancer** in the public subnet. The balancer forwards it over the local route to the **app server**, allowed by `app-sg`. The app queries the **database** (allowed by `db-sg`) and writes a file through the **private endpoint**.\n\nThe response retraces the path. The app and database never had a public IP.',
      scene: {
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv, vpcZones.peer],
        active: ['igw', 'lb', 'app', 'db'],
        hot: ['inet-igw', 'igw-lb', 'lb-app', 'app-db'],
        packets: [
          { path: ['inet', 'igw', 'lb', 'app', 'db'], label: 'GET /orders', tone: 'req' },
          { path: ['db', 'app', 'lb', 'igw', 'inet'], label: '200 OK', tone: 'res', delay: 5 },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- A **VPC** is your private cloud network; avoid clashing addresses.\n- **Subnets** live in one AZ; build in at least two.\n- **Public** subnets have a route to the **internet gateway**; private ones don’t.\n- A **NAT gateway** lets private servers out, but no strangers in.\n- **Security groups** guard each server and remember replies.\n- **NACLs** guard a whole subnet, forget replies and can block.\n- **Peering** and **private endpoints** keep traffic off the Internet.',
      deeper:
        '- A **VPC** is an isolated network with a CIDR you choose; avoid overlaps.\n- **Subnets** belong to one AZ; build in at least two.\n- **Public** = route `0.0.0.0/0` to an **internet gateway**; **private** = no such route.\n- **NAT gateways** allow outbound-only access from private subnets.\n- **Security groups**: stateful, allow-only, per interface, can reference each other.\n- **NACLs**: stateless, ordered, subnet-wide, can deny.\n- **Peering** (non-transitive) and **private endpoints** keep traffic off the Internet.',
      scene: {
        zones: [vpcZones.vpc, vpcZones.pub, vpcZones.priv, vpcZones.peer],
        active: ['igw', 'lb', 'nat', 'app', 'db', 'peer', 's3'],
      },
    },
  ],
  devNotes: [
    'Define networks as code (Terraform, CloudFormation, Bicep, Pulumi) so CIDRs, route tables and security groups are reviewed like any other change.',
    'Prefer security-group references (`source = app-sg`) over hard-coded IPs; they survive autoscaling and redeploys.',
    'Turn on VPC Flow Logs when debugging; `REJECT` entries tell you which security group or NACL is dropping traffic.',
    'Reach cloud services through private endpoints to cut NAT gateway data charges and keep traffic off the Internet.',
  ],
  interview: [
    {
      q: 'What makes a subnet public or private?',
      a: 'Its route table. A public subnet has a route for `0.0.0.0/0` to an internet gateway, and its resources can have public IPs. A private subnet has no route to the internet gateway; for outbound access it routes `0.0.0.0/0` to a NAT gateway instead. The subnet’s name has nothing to do with it.',
    },
    {
      q: 'Security groups vs network ACLs?',
      a: 'Security groups attach to network interfaces, are stateful so return traffic is allowed automatically, support only allow rules, and can reference other security groups. NACLs apply to whole subnets, are stateless so return traffic needs explicit rules (ephemeral ports), are evaluated in numbered order and support deny rules. Use security groups as the primary control and NACLs for coarse subnet-wide blocks.',
    },
    {
      q: 'Why is VPC peering non-transitive, and what do you use instead at scale?',
      a: 'A peering connection only exchanges routes between its two VPCs; it does not forward traffic on behalf of a third, which keeps the security boundary explicit. With many VPCs a full mesh grows as N² connections, so teams use a hub-and-spoke service such as AWS Transit Gateway, an Azure hub VNet with Virtual WAN, or GCP Network Connectivity Center.',
    },
  ],
  pitfalls: [
    'Choosing `10.0.0.0/16` for every VPC by default, then discovering they can never be peered.',
    'Putting databases in a public subnet “temporarily” and relying only on a password.',
    'Adding a NACL deny-all-but-443 and forgetting the ephemeral return ports.',
    'Assuming peering is transitive, so A can reach C through B.',
  ],
};

/* ───────────────────────── Lesson: BGP & the Internet ───────────────────────── */
const bgpInternet: Lesson = {
  id: 'bgp-internet',
  title: 'BGP: How the Internet Is Glued Together',
  minutes: 14,
  level: 'Advanced',
  summary: 'The Internet is about 75,000 separate networks. They keep telling each other which addresses they can reach. That conversation is called BGP.',
  bigIdea: 'BGP is like towns sharing road signs: each town tells its neighbours which streets it can deliver to, and the news spreads until everyone knows the way.',
  learn: [
    'What an autonomous system (one network) and its ASN (its ID number) are',
    'How route news spreads from network to network and builds a path',
    'Peering vs transit, and what an IXP is for',
    'How the 2021 Facebook outage and route hijacks happened',
    'How RPKI protects routes, and what it can’t protect',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'laptop', x: 70, y: 350, label: 'You', info: 'A subscriber of the local ISP.' },
      { id: 'isp', kind: 'isp', x: 200, y: 350, label: 'Your ISP', sub: 'AS 64500', info: 'A regional ISP: buys transit and peers at the local IXP.' },
      { id: 'ixp', kind: 'switch', x: 370, y: 350, label: 'IXP', sub: 'shared fabric', info: 'Internet Exchange Point: a big switch where hundreds of networks connect and peer.' },
      { id: 'meta', kind: 'router', x: 560, y: 350, label: 'Facebook', sub: 'AS 32934', info: 'A content network that announces its own prefixes, such as 157.240.0.0/16.' },
      { id: 'mdns', kind: 'dns', x: 700, y: 350, label: 'Its DNS', sub: 'authoritative', info: 'The authoritative name servers for facebook.com, reachable only if their prefixes are announced.' },
      { id: 't1', kind: 'isp', x: 270, y: 220, label: 'Transit A', sub: 'AS 3356', info: 'A tier-1 network that sells transit: reachability to the whole Internet.' },
      { id: 't2', kind: 'isp', x: 480, y: 220, label: 'Transit B', sub: 'AS 1299', info: 'Another tier-1 network. Tier-1s peer with each other for free.' },
      { id: 'rogue', kind: 'attacker', x: 680, y: 220, label: 'Rogue AS', sub: 'AS 64510', info: 'A misconfigured or malicious network announcing prefixes it does not own.' },
    ],
    links: [
      { from: 'user', to: 'isp' },
      { from: 'isp', to: 'ixp', label: 'peering' },
      { from: 'ixp', to: 'meta', label: 'peering' },
      { from: 'isp', to: 't1', label: 'transit' },
      { from: 't1', to: 't2' },
      { from: 't2', to: 'meta', label: 'transit' },
      { from: 'meta', to: 'mdns' },
      { from: 'rogue', to: 't2', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Problem',
      tag: 'problem',
      title: 'Who knows the way to Facebook?',
      body: 'Inside one network, **routers** (boxes that pass messages along) share directions with each other. But nobody owns the whole Internet. It is about **75,000 separate networks**, with over a million blocks of addresses. Your internet provider was never told how to reach Facebook. Somehow it must learn that Facebook’s addresses exist, and which neighbour to send messages to.',
      analogy: 'Imagine thousands of towns with no shared map. Your local post office must somehow learn which road leads to a town it has never heard of.',
      deeper:
        'Inside one network, routers learn routes from each other with an **IGP** such as OSPF. But the Internet has no owner: it is about **75,000 independent networks** and over **1 million IPv4 prefixes**.\n\nYour ISP has never been configured with a route to Facebook. Somehow it must learn that `157.240.0.0/16` exists, who owns it, and which neighbour to send the packets to. Every network needs that answer for every prefix, constantly updated.',
      scene: {
        hide: ['rogue'],
        active: ['isp'],
        notes: [{ at: 'isp', text: 'route to 157.240.0.0/16?', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'AS',
      tag: 'concept',
      title: 'Networks with ID numbers',
      body: 'Each separately run network is called an **autonomous system**, or **AS**. Each one gets a unique ID number, called an **ASN**, from official registries. Facebook is AS 32934. Inside, each network runs things its own way. But between networks, everyone speaks the same language: **BGP** (Border Gateway Protocol), the Internet’s way of sharing directions.',
      analogy: 'Think of each network as a town with its own town number. Each town runs its own streets, but all towns use one shared language to talk to each other.',
      deeper:
        'Each independently run network is an **autonomous system** (AS) with a globally unique **ASN**, assigned by regional registries such as RIPE, ARIN and APNIC. ASNs were 16-bit and are now 32-bit (over 4 billion).\n\nAn AS has its own routing policy. Inside, it runs whatever it likes. Between ASes, everyone speaks the same protocol: **BGP** (Border Gateway Protocol, version 4), over TCP port 179.',
      scene: {
        hide: ['rogue'],
        active: ['isp', 't1', 't2', 'meta'],
        tables: [
          {
            title: 'Some ASNs',
            cols: ['ASN', 'Network'],
            rows: [
              ['3356', 'Lumen (tier 1)'],
              ['1299', 'Arelion (tier 1)'],
              ['32934', 'Facebook / Meta'],
              ['64496-64511', 'documentation'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Announce',
      tag: 'technique',
      title: 'News spreads, and the path grows',
      body: 'Facebook tells its neighbours: “I can reach the addresses starting with `157.240`.” Each network that passes the news on **adds its own ID number** to a list called the **AS path**. When it reaches your provider, the list might say `3356 1299 32934`. That means: through Lumen, then Arelion, then Facebook. A network ignores any list that already has its own number, to avoid going in circles.',
      analogy: 'It’s like a note passed from town to town. Each town signs its name on the note, so you can see the whole route it took.',
      deeper:
        'Facebook’s routers announce “I can reach `157.240.0.0/16`” to their neighbours. Each AS that passes the announcement on **prepends its own ASN** to the **AS_PATH**.\n\nBy the time it reaches your ISP through transit, it reads `3356 1299 32934`: the route goes via Lumen, then Arelion, to Facebook. The AS_PATH both describes the route and prevents loops: an AS rejects any path that already contains its own number.',
      callout: { kind: 'key', text: 'Directions travel one way, and messages travel back the other way. Facebook shares its directions with the world; then everyone’s messages follow them back to Facebook.' },
      scene: {
        hide: ['rogue'],
        hot: ['t2-meta', 't1-t2', 'isp-t1'],
        packets: [
          { path: ['meta', 't2', 't1', 'isp'], label: '157.240/16 path 32934', tone: 'ctrl' },
          { path: ['meta', 'ixp', 'isp'], label: '157.240/16 path 32934', tone: 'ctrl', delay: 1 },
        ],
      },
    },
    {
      label: 'Best path',
      tag: 'concept',
      title: 'Choosing between roads',
      body: 'Now your provider knows two ways to reach Facebook. How does it choose? First it follows **business rules**: free routes through friendly neighbours beat paid ones. Next, it prefers the **shortest list** of networks. Here the direct route through the exchange wins: it is free and only one network long. BGP picks the route the business likes best, not always the fastest.',
      analogy: 'It’s like choosing between a free road through a friend’s town and a toll road through three towns. You take the free, shorter one.',
      deeper:
        'Your ISP now has two routes to the same prefix. BGP picks one with a list of tie-breakers, roughly:\n\n- highest **local preference** (business policy: customers, then peers, then paid transit)\n- **shortest AS_PATH**\n- then origin type, MED, and so on\n\nThe route through the IXP wins: it is a free peering link and a one-AS path. BGP is a **policy** protocol: it picks the route the business prefers, not necessarily the fastest one.',
      scene: {
        hide: ['rogue'],
        active: ['isp'],
        hot: ['isp-ixp', 'ixp-meta'],
        tables: [
          {
            title: 'ISP routes for 157.240.0.0/16',
            cols: ['Via', 'AS_PATH', 'Local pref'],
            rows: [
              ['IXP peer', '32934', '200 ✓'],
              ['Transit A', '3356 1299 32934', '100'],
            ],
            hi: [0],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Peer/Transit',
      tag: 'concept',
      title: 'Free swaps vs paid delivery',
      body: '- **Transit**: you **pay** a bigger network to carry your messages to the whole Internet.\n- **Peering**: two networks swap messages for their **own** customers, usually for free, because it helps both.\n\nThe biggest networks, called **tier 1**, reach everyone by peering alone. Most providers mix both: they peer as much as they can to save money, and pay for transit for the rest.',
      analogy: 'Peering is like two neighbouring towns delivering each other’s mail for free. Transit is paying a big delivery company to take your mail anywhere in the world.',
      deeper:
        '- **Transit**: you **pay** a provider to carry your traffic to the whole Internet and announce your routes everywhere. Customer–provider relationship.\n- **Peering**: two networks swap traffic for their **own** customers, usually for free (“settlement-free”), because both benefit.\n\n**Tier-1** networks reach everyone by peering alone and buy transit from no one. Most ISPs mix both: peer as much as possible to save money and latency, and buy transit for the rest.',
      scene: {
        hide: ['rogue'],
        active: ['t1', 't2', 'ixp'],
        hot: ['isp-t1', 't2-meta', 'isp-ixp', 'ixp-meta'],
        notes: [
          { at: 't1', text: 'transit: paid,\nwhole Internet', tone: 'data', pos: 'top' },
          { at: 'ixp', text: 'peering: free,\nown customers only', tone: 'ok', pos: 'top' },
        ],
      },
    },
    {
      label: 'IXP',
      tag: 'example',
      title: 'A meeting place for networks',
      body: 'An **IXP** (Internet Exchange Point) is a building with a huge **switch** (a box that connects many cables), where hundreds of networks plug in and swap messages. Now messages between you and Facebook cross one local switch, instead of travelling across continents. That means faster pages, lower costs, and traffic that stays in your own country.',
      analogy: 'Think of a big market square. Instead of sending goods the long way round, towns meet in the square and swap directly.',
      deeper:
        'An **IXP** (Internet Exchange Point) is a large switching fabric in a data centre, such as DE-CIX Frankfurt, AMS-IX or a regional exchange, where hundreds of networks plug in and set up peering sessions.\n\nTraffic between you and Facebook now crosses one local switch instead of two continents of transit. The results are lower latency, lower cost and traffic that stays in-country. CDNs and big content networks peer at hundreds of IXPs for exactly this reason.',
      scene: {
        hide: ['rogue'],
        active: ['ixp'],
        hot: ['user-isp', 'isp-ixp', 'ixp-meta'],
        dim: ['t1', 't2'],
        packets: [
          { path: ['user', 'isp', 'ixp', 'meta'], label: 'GET facebook.com', tone: 'req' },
          { path: ['meta', 'ixp', 'isp', 'user'], label: '200 OK', tone: 'res', delay: 3.6 },
        ],
      },
    },
    {
      label: '2021 outage',
      tag: 'example',
      title: 'The day Facebook vanished',
      body: 'On 4 October 2021, a mistake during maintenance cut off all of Facebook’s data centres from each other. Facebook’s **DNS** servers (the Internet’s phone book for its names) were built to stop sharing their directions if that happened. So they did. Within minutes, nobody on the Internet knew the way to them. Facebook, Instagram and WhatsApp were gone for about **six hours**.',
      analogy: 'It’s like a town taking down every road sign that points to it. The town is still there, but nobody can find the way in.',
      deeper:
        'During routine maintenance, a command meant to check backbone capacity accidentally disconnected all of Facebook’s data centres. Its DNS servers are designed to **withdraw their BGP announcements** when they cannot reach the data centres, and they did.\n\nWithin minutes the prefixes holding Facebook’s authoritative DNS vanished from the Internet’s routing tables. Resolvers everywhere got `SERVFAIL` for facebook.com, Instagram and WhatsApp for about **six hours**, and engineers even struggled to get into buildings whose badge systems depended on the same network.',
      callout: { kind: 'warn', text: 'If nobody knows the way to your network, it is as if you don’t exist. Always keep a backup way into your own systems.' },
      scene: {
        hide: ['rogue'],
        dim: ['mdns'],
        packets: [
          { path: ['meta', 't2', 't1'], label: 'WITHDRAW DNS prefixes', tone: 'bad' },
          { path: ['meta', 'ixp', 'isp'], label: 'WITHDRAW', tone: 'bad', delay: 0.5 },
          { path: ['user', 'isp', 'ixp'], label: 'DNS query', tone: 'req', lost: true, delay: 3 },
        ],
        notes: [{ at: 'mdns', text: 'unreachable:\nno route exists', tone: 'bad', pos: 'top' }],
      },
    },
    {
      label: 'Hijack',
      tag: 'problem',
      title: 'Fake road signs',
      body: 'BGP was built in 1989, and it **trusts** what neighbours say. So if a network wrongly claims a small part of Facebook’s addresses, routers believe it. Routers also prefer the **most exact** match, so the smaller, fake claim wins. Messages then go to the wrong network. In 2008 a mistake like this took YouTube offline around the world for about two hours.',
      analogy: 'Imagine someone puts up a fake sign saying “Facebook Street, this exact way!” It looks more precise than the real sign, so the traffic follows it.',
      deeper:
        'BGP was designed in 1989 to **trust** what neighbours say. If a rogue or misconfigured AS announces `157.240.1.0/24`, more specific than the real `/16`, routers prefer it by **longest-prefix match**, and traffic is sucked towards the wrong network.\n\nThis happens regularly. In 2008 Pakistan Telecom announced a YouTube `/24` to block it locally; the route leaked and took YouTube offline worldwide for about two hours. Similar hijacks have been used to steal cryptocurrency.',
      scene: {
        active: ['rogue'],
        hot: ['rogue-t2', 't1-t2', 'isp-t1'],
        dim: ['ixp'],
        packets: [
          { path: ['rogue', 't2', 't1', 'isp'], label: '157.240.1.0/24 (fake)', tone: 'bad' },
          { path: ['user', 'isp', 't1', 't2', 'rogue'], label: 'your traffic', tone: 'bad', delay: 3.8 },
        ],
      },
    },
    {
      label: 'RPKI',
      tag: 'technique',
      title: 'Signed proof of ownership',
      body: 'With **RPKI**, the owner of some addresses publishes a signed note: “Only AS 32934 may start directions for these addresses.” Routers check each new claim against those notes. A claim from the wrong network is marked **invalid** and thrown away. Over half of all routes now have these notes. But RPKI only checks who started a claim, not every step along the way.',
      analogy: 'It’s like a town hall certificate saying which town really owns each street. Before you trust a road sign, you check the certificate.',
      deeper:
        'With **RPKI**, prefix owners publish signed **ROAs** (Route Origin Authorizations) through their registry: “`157.240.0.0/16`, up to `/24`, may be originated by AS 32934.”\n\nRouters doing **Route Origin Validation** check each announcement. A route from AS 64510 is **invalid** and dropped. Over half of all routes are now covered by ROAs, and most large networks reject invalids. RPKI only checks the **origin**, though; validating the rest of the path is the job of newer work such as **ASPA**.',
      callout: { kind: 'tip', text: 'You can check whether an address block is protected with public RPKI tools, such as `rpki-client` or the RIPE RPKI dashboards.' },
      scene: {
        active: ['t2'],
        packets: [{ path: ['rogue', 't2'], label: '157.240.1.0/24', tone: 'bad', lost: true }],
        notes: [{ at: 't2', text: 'ROV: origin 64510\n≠ ROA 32934 → drop', tone: 'ok', pos: 'top' }],
        tables: [
          {
            title: 'Route origin validation',
            cols: ['Prefix', 'Origin', 'Result'],
            rows: [
              ['157.240.0.0/16', '32934', 'valid'],
              ['157.240.1.0/24', '64510', 'invalid → drop'],
            ],
            hi: [1],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- The Internet is thousands of networks (**autonomous systems**), each with an ID (**ASN**).\n- **BGP** spreads directions; each network adds its number to the **AS path**.\n- Business rules come first, then the shortest path.\n- **Transit** is paid; **peering** is a free swap, often at an **IXP**.\n- Stop sharing your directions and you vanish, like Facebook in 2021.\n- BGP trusts by default; **RPKI** checks who really owns addresses.',
      deeper:
        '- The Internet is a network of **autonomous systems**, each with an **ASN**.\n- **BGP** carries announcements between them; each hop prepends to the **AS_PATH**.\n- Route choice is **policy first** (local preference), then path length.\n- **Transit** is paid reachability; **peering** is free exchange, often at an **IXP**.\n- Withdrawing your routes makes you vanish, as Facebook did in 2021.\n- BGP trusts by default; **RPKI** origin validation blocks many hijacks.',
      scene: { active: ['user', 'isp', 'ixp', 'meta', 't1', 't2'], hide: ['rogue'] },
    },
  ],
  devNotes: [
    'Find who announces an IP: `whois -h whois.radb.net 157.240.1.35` or `curl https://stat.ripe.net/data/prefix-overview/data.json?resource=157.240.0.0/16`.',
    'Traceroutes that cross a long detour (Mumbai to Mumbai via London) are often BGP policy, not a bug; your provider’s looking glass shows the path.',
    'If you run your own IP space (BYOIP, anycast), publish ROAs for every prefix and monitor for hijacks with BGP alerting services.',
    'Multi-region apps should keep DNS and status pages on independent infrastructure, so a routing or backbone failure does not hide your own outage notice.',
  ],
  interview: [
    {
      q: 'What is BGP and how does it differ from OSPF?',
      a: 'BGP is the exterior gateway protocol that exchanges reachability between autonomous systems. It is a path-vector protocol: routes carry the full AS_PATH, and selection is driven by policy such as local preference before path length. OSPF is an interior protocol inside one network that computes shortest paths from link costs. BGP runs over TCP port 179 and scales to the full Internet table of over a million routes.',
    },
    {
      q: 'Explain peering vs transit.',
      a: 'Transit is a paid service: the provider carries your traffic to every destination and announces your prefixes to the rest of the Internet. Peering is an exchange between two networks of traffic for their own customers only, typically settlement-free, often at an IXP or over a private interconnect. Networks peer to cut transit costs and latency; tier-1 networks rely entirely on peering.',
    },
    {
      q: 'What happened in the October 2021 Facebook outage?',
      a: 'A maintenance command accidentally cut the links between Facebook’s data centres. Its authoritative DNS servers, detecting they could not reach the data centres, withdrew their BGP announcements. With those prefixes gone, no resolver could reach Facebook’s DNS, so facebook.com, Instagram and WhatsApp failed to resolve for about six hours. Recovery was slow because internal tools and physical access depended on the same network.',
    },
    {
      q: 'How does RPKI help, and what are its limits?',
      a: 'Prefix holders publish cryptographically signed ROAs listing which AS may originate a prefix and the maximum prefix length. Routers performing route origin validation drop announcements whose origin AS does not match. This stops accidental mis-originations and simple hijacks. It does not validate the rest of the AS path, so a forged path ending in the correct origin can still pass; ASPA and BGPsec address that.',
    },
  ],
  pitfalls: [
    'Assuming the Internet picks the fastest path; BGP picks the path that business policy prefers.',
    'Thinking the 2021 Facebook outage was “a DNS problem”: DNS failed because BGP routes were withdrawn after a backbone failure.',
    'Believing RPKI makes BGP secure end to end; it validates origins only.',
  ],
};

/* ───────────────────────── Lesson: Container & Kubernetes networking ───────────────────────── */
const node1 = { label: 'Node 1 · pods 10.244.1.0/24', x: 255, y: 175, w: 250, h: 255, tone: 'req' as const };
const node2 = { label: 'Node 2 · pods 10.244.2.0/24', x: 535, y: 175, w: 240, h: 255, tone: 'ctrl' as const };

const k8sNetworking: Lesson = {
  id: 'container-k8s-networking',
  title: 'Container & Kubernetes Networking',
  minutes: 16,
  level: 'Advanced',
  summary: 'Containers start and stop all the time. Docker and Kubernetes give each one an address, plus a steady name that others can always use.',
  bigIdea: 'Container networking is like the phone system in a huge office: every desk gets its own extension, and each team gets a hotline that rings whoever is on duty.',
  learn: [
    'How Docker connects containers and forwards ports to them',
    'The Kubernetes rule that every pod gets its own address, and the CNI plugins that build it',
    'How Services, kube-proxy and CoreDNS give pods a steady name and address',
    'The ways to let outside traffic in: ClusterIP, NodePort, LoadBalancer and Ingress',
    'What a service mesh and its helper proxies add',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'user', kind: 'laptop', x: 70, y: 300, label: 'User', info: 'Somebody on the Internet, or a developer on the host machine.' },
      { id: 'lb', kind: 'lb', x: 190, y: 300, label: 'Cloud LB', sub: 'type: LoadBalancer', info: 'Created automatically by the cloud provider for a Service of type LoadBalancer.' },
      { id: 'ing', kind: 'container', x: 320, y: 240, label: 'Ingress pod', sub: '10.244.1.5', info: 'An L7 proxy (ingress-nginx, Traefik, Envoy Gateway) routing by host and path.' },
      { id: 'web', kind: 'container', x: 440, y: 240, label: 'web', info: 'The frontend container (a pod in Kubernetes).' },
      { id: 'br', kind: 'switch', x: 320, y: 360, label: 'Bridge', sub: 'docker0 / cni0', info: 'A virtual switch inside the Linux kernel. Each container connects to it with a veth pair.' },
      { id: 'dns', kind: 'dns', x: 440, y: 360, label: 'CoreDNS', sub: '10.96.0.10', info: 'The cluster DNS server. Resolves Service names to ClusterIPs.' },
      { id: 'api1', kind: 'container', x: 600, y: 240, label: 'api pod', sub: '10.244.2.3', info: 'One replica of the api Deployment.' },
      { id: 'api2', kind: 'container', x: 720, y: 240, label: 'api pod', sub: '10.244.2.4', info: 'Another replica. Pods are cattle: they are replaced with new IPs all the time.' },
      { id: 'svc', kind: 'lb', x: 660, y: 360, label: 'api Service', sub: 'ClusterIP 10.96.0.20', info: 'Not a real box: a virtual IP implemented by rules on every node.' },
    ],
    links: [
      { from: 'user', to: 'lb' },
      { from: 'lb', to: 'ing' },
      { from: 'ing', to: 'web' },
      { from: 'user', to: 'br', dashed: true, label: 'host :8080' },
      { from: 'br', to: 'web' },
      { from: 'br', to: 'ing' },
      { from: 'br', to: 'api1', dashed: true, label: 'node to node' },
      { from: 'web', to: 'svc', dashed: true },
      { from: 'svc', to: 'api1' },
      { from: 'svc', to: 'api2' },
      { from: 'web', to: 'dns', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Bridge',
      tag: 'problem',
      title: 'Every container gets its own little network',
      body: 'A **container** is a small, boxed-up program running on a computer. Each one gets its own private network setup, with its own address and its own **ports** (numbered doors for programs). That’s why two containers can both use port 80. Docker joins them with a **bridge** (a pretend network switch inside the computer). When a container talks to the Internet, it borrows the computer’s address.',
      analogy: 'It’s like an office where every desk has its own phone extension. All the phones plug into one switchboard on the floor.',
      deeper:
        'A container runs in its own **network namespace**: its own interfaces, IP, routing table and ports. That is why two containers can both listen on port 80.\n\nBy default Docker creates a Linux bridge `docker0` (`172.17.0.0/16`) and plugs each container in with a **veth pair**, a virtual cable. The container gets `172.17.0.2`; outbound traffic is NATed (masqueraded) to the host’s IP.',
      scene: {
        hide: ['lb', 'ing', 'api1', 'api2', 'svc', 'dns'],
        zones: [{ label: 'Docker host 172.17.0.0/16', x: 255, y: 175, w: 250, h: 255, tone: 'req' }],
        active: ['web', 'br'],
        hot: ['br-web'],
        notes: [
          { at: 'web', text: 'container\n172.17.0.2', tone: 'req', pos: 'right' },
          { at: 'br', text: 'docker0 172.17.0.1', pos: 'right' },
        ],
      },
    },
    {
      label: 'Port map',
      tag: 'technique',
      title: 'Forwarding a port: -p 8080:80',
      body: 'A container’s address can’t be seen from outside its computer. So you tell Docker `-p 8080:80`. That means: anything arriving at the computer’s port 8080 is passed to the container’s port 80. On a Docker network you create yourself, containers can also find each other **by name**, so `web` can simply call `db`.',
      analogy: 'It’s like reception saying, “Calls to the main number, extension 8080, go to the desk at extension 80.” Coworkers can also just dial each other by name.',
      deeper:
        'The container’s `172.17.0.2` is invisible outside the host. `docker run -p 8080:80 nginx` adds a **DNAT** rule: traffic to the host’s port 8080 is rewritten to `172.17.0.2:80`.\n\nOn a **user-defined network** (`docker network create app`, or any Docker Compose project) containers also get built-in DNS, so `web` can reach `db` by its service name instead of an IP.',
      callout: { kind: 'warn', text: '`-p 8080:80` opens the port to anyone who can reach your computer, and can slip past your firewall. Use `-p 127.0.0.1:8080:80` to keep it just for you.' },
      scene: {
        hide: ['lb', 'ing', 'api1', 'api2', 'svc', 'dns'],
        zones: [{ label: 'Docker host 172.17.0.0/16', x: 255, y: 175, w: 250, h: 255, tone: 'req' }],
        active: ['web'],
        hot: ['user-br', 'br-web'],
        packets: [
          { path: ['user', 'br', 'web'], label: 'host:8080 → :80', tone: 'req' },
          { path: ['web', 'br', 'user'], label: '200 OK', tone: 'res', delay: 2.6 },
        ],
      },
    },
    {
      label: 'Pod IPs',
      tag: 'concept',
      title: 'Every pod gets its own address',
      body: '**Kubernetes** runs containers across many computers, called **nodes**. It groups containers into **pods**. It has three simple rules: every pod gets its own address; every pod can reach every other pod, even on another node, without any address swapping; and containers in the same pod share one address. So the web pod can call an api pod on another node directly.',
      analogy: 'Imagine a company with many office buildings. Every desk in every building gets its own direct phone number, so anyone can call anyone without going through reception.',
      deeper:
        'Kubernetes sets three rules:\n\n- every **pod** gets its own IP address\n- every pod can reach every other pod, on any node, **without NAT**\n- containers in the same pod share one network namespace, so they talk over `localhost`\n\nEach node gets a slice of the pod range (`10.244.1.0/24`, `10.244.2.0/24`). The `web` pod on node 1 calls `10.244.2.3` on node 2 directly, with no port mapping.',
      scene: {
        hide: ['lb', 'svc', 'dns'],
        zones: [node1, node2],
        active: ['web', 'api1'],
        hot: ['br-web', 'br-api1'],
        packets: [{ path: ['web', 'br', 'api1'], label: '→ 10.244.2.3', tone: 'req' }],
        notes: [{ at: 'web', text: 'pod 10.244.1.7', tone: 'req', pos: 'top' }],
      },
    },
    {
      label: 'CNI',
      tag: 'concept',
      title: 'Who builds the network?',
      body: 'Kubernetes sets the rules but doesn’t build the network itself. A **CNI plugin** (an add-on that sets up the network) does. When a pod starts, the plugin plugs in a virtual cable, hands out an address and sets up directions. Some plugins wrap pod messages in an extra envelope to travel between nodes. Others put pod addresses straight onto the real network.',
      analogy: 'Kubernetes is the boss who says, “Every desk needs a phone.” The CNI plugin is the phone company that actually runs the wires.',
      deeper:
        'Kubernetes defines the rules but does not implement them. A **CNI** plugin does: when a pod starts, it creates the veth pair, assigns an IP and sets up routes.\n\nThere are two broad styles. **Overlay** networks wrap pod packets in VXLAN or Geneve between nodes and work on any underlying network. **Routed** or native setups put pod IPs directly on the network (BGP with Calico, or real VPC IPs with the AWS VPC CNI and Azure CNI), avoiding encapsulation overhead.',
      callout: { kind: 'tip', text: 'Cilium is a popular plugin that uses **eBPF** (tiny programs that run inside the computer’s core) to move messages quickly. Many cloud clusters now use it by default.' },
      scene: {
        hide: ['lb', 'svc', 'dns'],
        zones: [node1, node2],
        active: ['br'],
        packets: [{ path: ['web', 'br', 'api1'], label: 'VXLAN-wrapped', tone: 'ctrl' }],
        tables: [
          {
            title: 'Popular CNI plugins',
            cols: ['Plugin', 'Approach'],
            rows: [
              ['Flannel', 'VXLAN overlay'],
              ['Calico', 'BGP routes or VXLAN'],
              ['Cilium', 'eBPF, overlay or native'],
              ['AWS VPC CNI', 'real VPC IPs'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'Service',
      tag: 'concept',
      title: 'A steady address for changing pods',
      body: 'Pods don’t last long. An update or a crash replaces them, and the new ones get **new addresses**. So writing down a pod’s address won’t work. Instead you make a **Service**: one steady address for a whole group of matching pods. Kubernetes keeps track of which pods behind it are healthy. Others call the Service, and the calls get shared among the pods.',
      analogy: 'It’s like a team hotline. People come and go and desks change, but you always dial the same hotline, and it rings someone on the team.',
      deeper:
        'Pods are disposable: a deploy or a crash replaces them, with **new IPs**. Hard-coding `10.244.2.3` would break within hours.\n\nA **Service** gives a group of pods (selected by labels such as `app: api`) one stable virtual IP, the **ClusterIP** `10.96.0.20`, and a port. Kubernetes keeps the list of healthy, ready pod IPs behind it (its **EndpointSlices**) up to date automatically. Clients call the Service; traffic is spread across the pods.',
      scene: {
        hide: ['lb', 'br', 'dns'],
        zones: [node1, node2],
        active: ['svc'],
        hot: ['web-svc', 'svc-api1', 'svc-api2'],
        packets: [
          { path: ['web', 'svc', 'api1'], label: '10.96.0.20:80', tone: 'req' },
          { path: ['web', 'svc', 'api2'], label: '10.96.0.20:80', tone: 'req', delay: 1 },
        ],
      },
    },
    {
      label: 'kube-proxy',
      tag: 'technique',
      title: 'The Service is just a set of rules',
      body: 'Surprise: no computer actually owns the Service’s address! A helper called **kube-proxy** runs on every node. It writes rules into each computer: “A message for the Service address goes to one of these pod addresses instead.” So the message is redirected before it even leaves the sending computer. Some plugins, like Cilium, can do this job instead.',
      analogy: 'The hotline has no phone of its own. Every floor’s switchboard has a note saying “Hotline calls go to Sam or Priya,” and it connects you straight to one of them.',
      deeper:
        'No machine actually owns `10.96.0.20`. **kube-proxy** runs on every node, watches Services and endpoints, and programs the kernel (**iptables** or **IPVS** rules) so that a packet to the ClusterIP is DNATed to one of the pod IPs, picked at random or round robin.\n\nSo the “load balancing” happens on the sending node, before the packet ever leaves it. eBPF-based CNIs like Cilium can replace kube-proxy entirely.',
      callout: { kind: 'key', text: 'You can’t `ping` a Service address. It only exists as forwarding rules, and those rules usually match only normal TCP and UDP traffic.' },
      scene: {
        hide: ['lb', 'br', 'dns'],
        zones: [node1, node2],
        active: ['svc'],
        packets: [{ path: ['web', 'svc', 'api2'], label: 'DNAT → 10.244.2.4', tone: 'ctrl' }],
        notes: [{ at: 'svc', text: 'virtual IP:\nrules on every node', tone: 'ctrl', pos: 'left' }],
        tables: [
          {
            title: 'kube-proxy rules (simplified)',
            cols: ['Match', 'DNAT to', 'Share'],
            rows: [
              ['10.96.0.20:80', '10.244.2.3:8080', '50%'],
              ['10.96.0.20:80', '10.244.2.4:8080', '50%'],
            ],
            corner: 'tl',
          },
        ],
      },
    },
    {
      label: 'CoreDNS',
      tag: 'technique',
      title: 'Calling services by name',
      body: 'Nobody wants to remember addresses. So every pod is set up to ask **CoreDNS** (the cluster’s phone book) about names. The web app just calls `http://api`. CoreDNS looks up `api` and replies with the Service’s address. Then the forwarding rules take it from there. To reach a Service in a different area, called a **namespace**, add that area’s name, like `api.shop`.',
      analogy: 'It’s like the office phone book. You look up “api team,” get their hotline number, and the switchboard does the rest.',
      deeper:
        'Every pod’s `/etc/resolv.conf` points at **CoreDNS** (`nameserver 10.96.0.10`) with search domains such as `default.svc.cluster.local`.\n\nSo the web app just calls `http://api`. The resolver expands it to `api.default.svc.cluster.local`, CoreDNS answers `10.96.0.20`, and kube-proxy rules do the rest. From another namespace use `api.shop` or the full name. A **headless** Service (`clusterIP: None`) returns the pod IPs directly instead.',
      scene: {
        hide: ['lb', 'br'],
        zones: [node1, node2],
        active: ['dns'],
        hot: ['web-dns'],
        packets: [
          { path: ['web', 'dns'], label: 'api.default.svc?', tone: 'req' },
          { path: ['dns', 'web'], label: '10.96.0.20', tone: 'res', delay: 1.4 },
          { path: ['web', 'svc', 'api1'], label: 'GET /items', tone: 'req', delay: 2.8 },
        ],
      },
    },
    {
      label: 'Exposing',
      tag: 'concept',
      title: 'Getting traffic in from outside',
      body: '- **ClusterIP** (the default): only reachable from inside the cluster.\n- **NodePort**: opens the same numbered door on every node.\n- **LoadBalancer**: asks the cloud for a real load balancer in front.\n- **Ingress** (or the newer **Gateway API**): one front door that reads each web address, sending `/api` to the api pods and `/` to the web pods.\n\nMost teams use one load balancer in front of one Ingress.',
      analogy: 'It’s like an office with one main entrance and a receptionist who reads your visitor pass and sends you to the right team. Inside, teams just use their own extensions.',
      deeper:
        '- **ClusterIP** (default): reachable only inside the cluster.\n- **NodePort**: opens the same port (30000–32767) on every node.\n- **LoadBalancer**: asks the cloud for a real load balancer that forwards to the nodes.\n- **Ingress** (and its successor, the **Gateway API**): one L7 entry point that routes by host and path (`shop.example.com/api` → api, `/` → web) and terminates TLS.\n\nThe common pattern: one LoadBalancer in front of an ingress controller, and plain ClusterIPs for everything else.',
      scene: {
        hide: ['br'],
        zones: [node1, node2],
        active: ['lb', 'ing'],
        hot: ['user-lb', 'lb-ing', 'ing-web'],
        packets: [
          { path: ['user', 'lb', 'ing', 'web'], label: 'shop.example.com/', tone: 'req' },
          { path: ['web', 'ing', 'lb', 'user'], label: '200 OK', tone: 'res', delay: 3.8 },
        ],
        tables: [
          {
            title: 'Service types',
            cols: ['Type', 'Reachable from'],
            rows: [
              ['ClusterIP', 'inside cluster'],
              ['NodePort', 'node IP:30000-32767'],
              ['LoadBalancer', 'cloud LB public IP'],
            ],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Mesh',
      tag: 'tradeoff',
      title: 'A personal assistant for every pod',
      body: 'As the number of services grows, every team rebuilds the same things: retries, timeouts, locking messages and keeping score. A **service mesh** moves these jobs out of the app. A small helper called a **sidecar proxy** sits next to each app and handles all its messages. You get locked, checked connections (**mTLS**) for free. The cost: a little extra delay, memory and complexity.',
      analogy: 'Imagine every worker gets a personal assistant who answers their phone, checks who is calling, and tries again if the line is busy. Handy, but now there are twice as many people.',
      deeper:
        'As services multiply, every team re-implements retries, timeouts, encryption and metrics. A **service mesh** (Istio, Linkerd) moves that into the network: a **sidecar proxy** such as Envoy runs in each pod and intercepts all its traffic.\n\nYou get automatic **mTLS** between services, retries, traffic splitting for canaries, and uniform metrics and traces, without changing app code. The cost is extra latency, memory and operational complexity. Newer “sidecar-less” modes, such as Istio ambient mode, move the proxy to each node.',
      scene: {
        hide: ['lb', 'br', 'dns'],
        zones: [node1, node2],
        active: ['web', 'api1', 'api2'],
        packets: [
          { path: ['web', 'svc', 'api1'], label: 'mTLS', tone: 'ok' },
          { path: ['web', 'svc', 'api2'], label: 'mTLS', tone: 'ok', delay: 0.8 },
        ],
        notes: [
          { at: 'web', text: 'app + Envoy sidecar', tone: 'ok', pos: 'top' },
          { at: 'api2', text: 'sidecar verifies identity', tone: 'ok', pos: 'top' },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body: '- Docker joins containers with a **bridge**; `-p` forwards a port.\n- In Kubernetes **every pod gets an address**; a **CNI** plugin builds this.\n- A **Service** gives a group of pods one steady address; **kube-proxy** turns it into rules.\n- **CoreDNS** turns names like `api` into that address.\n- **NodePort**, **LoadBalancer** and **Ingress** let outside traffic in.\n- A **service mesh** adds helpers for locking, retries and stats.',
      deeper:
        '- Each container has its own **network namespace**; Docker connects them with a **bridge** and NAT, and `-p` adds DNAT.\n- In Kubernetes **every pod gets an IP** and reaches every other pod without NAT; a **CNI** plugin builds that.\n- A **Service** gives pods a stable **ClusterIP**; **kube-proxy** (or eBPF) turns it into DNAT rules.\n- **CoreDNS** maps `api` to the ClusterIP.\n- **NodePort**, **LoadBalancer** and **Ingress** or the Gateway API bring outside traffic in.\n- A **service mesh** adds mTLS, retries and telemetry through proxies.',
      scene: { hide: ['br'], zones: [node1, node2], active: ['lb', 'ing', 'web', 'dns', 'svc', 'api1', 'api2'] },
    },
  ],
  devNotes: [
    'Debug from inside the cluster: `kubectl run tmp --rm -it --image=nicolaka/netshoot -- bash`, then `dig api.default.svc.cluster.local` and `curl http://api`.',
    'If a Service has no traffic, run `kubectl get endpointslices -l kubernetes.io/service-name=api`: an empty list means the selector labels do not match, or the readiness probe is failing.',
    'Bind your app to `0.0.0.0` inside the container, not `127.0.0.1`, or port mapping and Services cannot reach it.',
    'Use NetworkPolicies to default-deny pod traffic and allow only what each service needs; without them, every pod can talk to every other pod.',
  ],
  interview: [
    {
      q: 'Explain the Kubernetes networking model.',
      a: 'Every pod gets its own IP, and all pods can communicate with all other pods across nodes without NAT. Containers within a pod share a network namespace and talk over localhost. Kubernetes does not implement this itself; a CNI plugin such as Calico, Cilium or the AWS VPC CNI assigns IPs and sets up routing, either with an overlay like VXLAN or by routing pod IPs natively.',
    },
    {
      q: 'How does a ClusterIP Service work?',
      a: 'A Service selects pods by label and gets a virtual ClusterIP. Kubernetes keeps EndpointSlices listing the ready pod IPs. kube-proxy on every node watches these and programs iptables or IPVS rules (or Cilium uses eBPF) so packets to the ClusterIP are DNATed to one backend pod. CoreDNS gives the Service a DNS name so clients use `api` instead of an IP.',
    },
    {
      q: 'What is the difference between a LoadBalancer Service and an Ingress?',
      a: 'A LoadBalancer Service provisions a cloud load balancer, typically L4, that forwards one port to one Service, so each exposed service costs a load balancer. An Ingress is an L7 routing configuration served by an ingress controller: one entry point that routes many hostnames and paths to different Services and terminates TLS. The Gateway API is the newer, more expressive successor to Ingress.',
    },
    {
      q: 'What does a service mesh give you, and what does it cost?',
      a: 'A mesh puts a proxy beside each workload (sidecar) or on each node (ambient). It provides mutual TLS with workload identities, retries and timeouts, traffic splitting, and consistent metrics and traces without app changes. Costs: extra hops of latency, CPU and memory for proxies, more moving parts to upgrade and debug, and a learning curve. It pays off with many services and strict security needs.',
    },
  ],
  pitfalls: [
    'Hard-coding pod IPs; they change on every restart. Always use the Service name.',
    'Trying to `ping` a ClusterIP to test it; it usually does not answer ICMP. Test with `curl` on the Service port.',
    'Assuming pods are isolated by default; without NetworkPolicies, any pod can reach any other pod.',
    'Creating one LoadBalancer per microservice instead of a shared Ingress or Gateway, multiplying cost.',
  ],
};

const chapter: Chapter = {
  id: 'cloud',
  num: 10,
  title: 'Cloud & Modern Networking',
  blurb: 'Software-defined networks in the cloud, the BGP glue that holds the Internet together, and how containers get connected.',
  lessons: [vpcNetworking, bgpInternet, k8sNetworking],
  quiz: [
    {
      q: 'What makes an AWS subnet “public”?',
      options: [
        'Its name contains “public”',
        'Its route table has a 0.0.0.0/0 route to an internet gateway',
        'It uses a /24 prefix',
        'It has a NAT gateway inside it',
      ],
      answer: 1,
      explain: 'Public vs private is determined by the route table: a default route to an internet gateway makes the subnet public.',
    },
    {
      q: 'You added a NACL allowing inbound 443 only. HTTPS connections now hang until they time out. Why?',
      options: [
        'NACLs are stateless, so return traffic to ephemeral ports must be allowed explicitly',
        'Security groups override NACLs',
        'Port 443 requires a NAT gateway',
        'The internet gateway blocks HTTPS by default',
      ],
      answer: 0,
      explain: 'A NACL does not track connections; without a rule allowing outbound traffic to ports 1024–65535, responses are dropped.',
    },
    {
      q: 'Private app servers must download OS updates but must never accept inbound connections from the Internet. What do you use?',
      options: ['An internet gateway route', 'VPC peering', 'A NAT gateway', 'A public IP on each server'],
      answer: 2,
      explain: 'A NAT gateway lets private instances start outbound connections and receive replies, while nothing outside can initiate a connection in.',
    },
    {
      q: 'What finally made facebook.com unreachable worldwide on October 4, 2021?',
      options: [
        'An expired TLS certificate',
        'A DDoS attack on its CDN',
        'A typo in its DNS zone file',
        'Its DNS servers withdrew their BGP announcements after the backbone was cut',
      ],
      answer: 3,
      explain: 'A maintenance error disconnected Facebook’s data centres; its DNS servers then withdrew their BGP routes, so no resolver could reach them.',
    },
    {
      q: 'A rogue AS announces a /24 inside your /16. Why does traffic for that /24 go to the rogue AS?',
      options: ['Routers prefer the longest (most specific) matching prefix', 'Its AS_PATH is longer', 'BGP always picks the newest route', 'Its ASN is lower'],
      answer: 0,
      explain: 'Forwarding uses longest-prefix match, so a more specific /24 beats the legitimate /16 regardless of AS path.',
    },
    {
      q: 'In Kubernetes, how does a pod reliably reach the `api` pods whose IPs keep changing?',
      options: [
        'By hard-coding the current pod IPs in a ConfigMap',
        'Through the `api` Service’s ClusterIP, resolved by CoreDNS',
        'Through a NodePort on its own node',
        'By scanning 10.244.0.0/16',
      ],
      answer: 1,
      explain: 'A Service provides a stable ClusterIP and DNS name; kube-proxy or eBPF rules forward to whichever pods are currently ready.',
    },
    {
      q: 'Your container runs `node server.js` listening on 127.0.0.1:3000. `docker run -p 3000:3000` gives “connection reset” from the host. What is the fix?',
      options: [
        'Use host port 80 instead',
        'Add a security group rule',
        'Make the server listen on 0.0.0.0 inside the container',
        'Restart the Docker daemon',
      ],
      answer: 2,
      explain: 'Inside the container, 127.0.0.1 is the container’s own loopback. Traffic forwarded to the container’s bridge IP never reaches a localhost-only listener.',
    },
  ],
  terms: {
    AZ: { full: 'Availability Zone', desc: 'One or more isolated data centres within a cloud region, with separate power and networking.' },
    NACL: { full: 'Network Access Control List', desc: 'A stateless, ordered allow/deny rule list applied at a cloud subnet boundary.' },
    IXP: { full: 'Internet Exchange Point', desc: 'A shared switching facility where many networks connect to exchange traffic directly (peering).' },
    RPKI: { full: 'Resource Public Key Infrastructure', desc: 'A system of signed certificates proving which AS may originate which IP prefixes in BGP.' },
    ROA: { full: 'Route Origin Authorization', desc: 'A signed RPKI object stating which AS may announce a prefix, and up to what prefix length.' },
    ROV: { full: 'Route Origin Validation', desc: 'Checking BGP announcements against RPKI ROAs and dropping those with the wrong origin AS.' },
    ASPA: { full: 'Autonomous System Provider Authorization', desc: 'An RPKI extension that lets networks declare their upstream providers so routers can detect forged or leaked AS paths.' },
    MED: { full: 'Multi-Exit Discriminator', desc: 'A BGP attribute that hints to a neighbouring AS which of several links it should prefer for incoming traffic.' },
    eBPF: { full: 'extended Berkeley Packet Filter', desc: 'A Linux kernel feature for running small, verified programs on packets and system events; used by Cilium for fast networking.' },
    IPVS: { full: 'IP Virtual Server', desc: 'A Linux kernel L4 load balancer that kube-proxy can use instead of iptables for Services.' },
    DNAT: { full: 'Destination Network Address Translation', desc: 'Rewriting a packet’s destination address or port, as in port mapping or Service forwarding.' },
    mTLS: { full: 'mutual TLS', desc: 'TLS where both client and server present certificates, so each side proves its identity.' },
    BYOIP: { full: 'Bring Your Own IP', desc: 'Announcing IP prefixes you own from a cloud provider’s network.' },
  },
};

export default chapter;
