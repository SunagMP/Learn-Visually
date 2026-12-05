export const PORTS: [string, string, string, string][] = [
  ['20/21', 'TCP', 'FTP', 'File transfer (data/control) — legacy, unencrypted'],
  ['22', 'TCP', 'SSH / SFTP', 'Secure remote shell and file transfer'],
  ['23', 'TCP', 'Telnet', 'Unencrypted remote shell — avoid'],
  ['25', 'TCP', 'SMTP', 'Mail server to mail server'],
  ['53', 'UDP/TCP', 'DNS', 'Name resolution (TCP for large replies / zone transfers)'],
  ['67/68', 'UDP', 'DHCP', 'Server / client address assignment'],
  ['80', 'TCP', 'HTTP', 'Plain web traffic'],
  ['110', 'TCP', 'POP3', 'Download email'],
  ['123', 'UDP', 'NTP', 'Clock synchronisation'],
  ['143', 'TCP', 'IMAP', 'Read email on server'],
  ['161', 'UDP', 'SNMP', 'Device monitoring'],
  ['179', 'TCP', 'BGP', 'Routing between autonomous systems'],
  ['443', 'TCP/UDP', 'HTTPS', 'Web over TLS (UDP = HTTP/3 over QUIC)'],
  ['465/587', 'TCP', 'SMTPS / Submission', 'Clients sending mail'],
  ['993', 'TCP', 'IMAPS', 'IMAP over TLS'],
  ['1433', 'TCP', 'MS SQL Server', 'Database'],
  ['3306', 'TCP', 'MySQL', 'Database'],
  ['3389', 'TCP', 'RDP', 'Windows Remote Desktop'],
  ['5432', 'TCP', 'PostgreSQL', 'Database'],
  ['6379', 'TCP', 'Redis', 'In-memory cache'],
  ['8080', 'TCP', 'HTTP-alt', 'Dev servers / proxies'],
  ['27017', 'TCP', 'MongoDB', 'Database'],
];

export const OSI: [string, string, string, string, string][] = [
  ['7', 'Application', 'Data', 'HTTP, DNS, SMTP, SSH', 'L7 load balancer, WAF'],
  ['6', 'Presentation', 'Data', 'TLS*, encoding, compression', '—'],
  ['5', 'Session', 'Data', 'Sessions, RPC*', '—'],
  ['4', 'Transport', 'Segment / Datagram', 'TCP, UDP, QUIC', 'L4 load balancer, firewall'],
  ['3', 'Network', 'Packet', 'IP, ICMP, IPsec', 'Router'],
  ['2', 'Data Link', 'Frame', 'Ethernet, Wi-Fi, ARP*, VLAN', 'Switch, bridge, AP'],
  ['1', 'Physical', 'Bits', 'Cables, fibre, radio', 'Hub, repeater, NIC'],
];

export const HTTP_CODES: [string, string, string][] = [
  ['200', 'OK', 'Success'],
  ['201', 'Created', 'Resource created (POST)'],
  ['204', 'No Content', 'Success, empty body'],
  ['301', 'Moved Permanently', 'Cacheable redirect'],
  ['302 / 307', 'Found / Temporary Redirect', '307 keeps the method'],
  ['304', 'Not Modified', 'Use your cached copy (ETag / If-Modified-Since)'],
  ['400', 'Bad Request', 'Malformed request'],
  ['401', 'Unauthorized', 'Not authenticated (who are you?)'],
  ['403', 'Forbidden', 'Authenticated but not allowed'],
  ['404', 'Not Found', 'No such resource'],
  ['409', 'Conflict', 'State conflict, e.g. version mismatch'],
  ['429', 'Too Many Requests', 'Rate limited — back off (Retry-After)'],
  ['500', 'Internal Server Error', 'Bug / unhandled error on server'],
  ['502', 'Bad Gateway', 'Proxy got a bad reply from upstream'],
  ['503', 'Service Unavailable', 'Overloaded or down for maintenance'],
  ['504', 'Gateway Timeout', 'Proxy timed out waiting for upstream'],
];

export const TCP_STATES: [string, string][] = [
  ['LISTEN', 'Server waiting for connections'],
  ['SYN_SENT', 'Client sent SYN, waiting for SYN-ACK'],
  ['SYN_RECEIVED', 'Server got SYN, sent SYN-ACK'],
  ['ESTABLISHED', 'Open — data flows both ways'],
  ['FIN_WAIT_1/2', 'We sent FIN, waiting for ACK / peer FIN'],
  ['CLOSE_WAIT', 'Peer closed; our app has not called close() yet (leak if many!)'],
  ['LAST_ACK', 'We sent our FIN after CLOSE_WAIT'],
  ['TIME_WAIT', 'Active closer waits 2×MSL for stray packets'],
  ['CLOSED', 'No connection'],
];

export const CIDR: [string, string, string][] = [
  ['/8', '255.0.0.0', '16,777,214'],
  ['/16', '255.255.0.0', '65,534'],
  ['/20', '255.255.240.0', '4,094'],
  ['/22', '255.255.252.0', '1,022'],
  ['/24', '255.255.255.0', '254'],
  ['/25', '255.255.255.128', '126'],
  ['/26', '255.255.255.192', '62'],
  ['/27', '255.255.255.224', '30'],
  ['/28', '255.255.255.240', '14'],
  ['/30', '255.255.255.252', '2'],
  ['/32', '255.255.255.255', '1 (single host)'],
];

export const SPECIAL_IPS: [string, string][] = [
  ['10.0.0.0/8', 'Private (RFC 1918)'],
  ['172.16.0.0/12', 'Private (RFC 1918)'],
  ['192.168.0.0/16', 'Private (RFC 1918)'],
  ['100.64.0.0/10', 'Carrier-grade NAT (CGNAT)'],
  ['127.0.0.0/8', 'Loopback (localhost)'],
  ['169.254.0.0/16', 'Link-local / APIPA (DHCP failed)'],
  ['0.0.0.0/0', 'Default route / “any address”'],
  ['::1', 'IPv6 loopback'],
  ['fe80::/10', 'IPv6 link-local'],
  ['fc00::/7', 'IPv6 unique local (private)'],
];

export const WHICH: [string, string, string][] = [
  ['Reliable ordered bytes (web, APIs, DB)', 'TCP', 'Retransmits, ordering, congestion control'],
  ['Low-latency, loss-tolerant (voice, games)', 'UDP', 'No retransmit delay; app handles loss'],
  ['Modern web with lossy mobile networks', 'QUIC / HTTP/3', 'No TCP head-of-line blocking, fast handshakes'],
  ['Server pushes live updates one way', 'SSE', 'Simple, plain HTTP, auto-reconnect'],
  ['Two-way real-time (chat, collab)', 'WebSocket', 'Full-duplex over one upgraded connection'],
  ['Browser peer-to-peer media', 'WebRTC', 'UDP-based, NAT traversal built in'],
  ['Service-to-service RPC', 'gRPC (HTTP/2)', 'Binary, streaming, typed contracts'],
  ['Remote admin', 'SSH', 'Encrypted, key-based auth'],
];

export const COMMANDS: [string, string, string][] = [
  ['Show my IP / interfaces', 'ipconfig /all', 'ip addr   (or ifconfig)'],
  ['Test reachability', 'ping example.com', 'ping -c 4 example.com'],
  ['Show the path', 'tracert example.com', 'traceroute / mtr example.com'],
  ['DNS lookup', 'nslookup example.com', 'dig example.com +short'],
  ['ARP cache', 'arp -a', 'ip neigh'],
  ['Routing table', 'route print', 'ip route'],
  ['Open ports / connections', 'netstat -ano', 'ss -tulpn'],
  ['Test a TCP port', 'Test-NetConnection host -Port 443', 'nc -vz host 443'],
  ['See HTTP in detail', 'curl -v https://example.com', 'curl -v https://example.com'],
  ['Inspect a TLS cert', 'openssl s_client -connect host:443', 'openssl s_client -connect host:443'],
  ['Flush DNS cache', 'ipconfig /flushdns', 'resolvectl flush-caches'],
  ['Capture packets', 'Wireshark / pktmon', 'tcpdump -i any port 443'],
];
