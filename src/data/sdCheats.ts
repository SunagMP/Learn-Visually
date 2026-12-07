export const SD_LATENCY: string[][] = [
  ['L1 cache reference', '0.5 ns', ''],
  ['Main memory reference', '100 ns', '200× L1'],
  ['Compress 1 KB (Snappy)', '3 µs', ''],
  ['Read 1 MB sequentially from memory', '10 µs', ''],
  ['SSD random read', '100 µs', '~1,000× memory'],
  ['Round trip inside one data centre', '0.5 ms', ''],
  ['Read 1 MB sequentially from SSD', '1 ms', ''],
  ['Disk (HDD) seek', '10 ms', ''],
  ['Round trip California ↔ Netherlands', '150 ms', 'speed of light is the limit'],
];

export const SD_NINES: string[][] = [
  ['99%', '3.65 days', '7.2 hours', 'Internal tools'],
  ['99.9%', '8.8 hours', '43.8 minutes', 'Typical SaaS'],
  ['99.95%', '4.4 hours', '21.9 minutes', 'Cloud VM SLA'],
  ['99.99%', '52.6 minutes', '4.4 minutes', 'Payments, core APIs'],
  ['99.999%', '5.3 minutes', '26 seconds', 'Telecom; needs multi-region'],
];

export const SD_STORAGE: string[][] = [
  ['Relational (PostgreSQL, MySQL)', 'Transactions, joins, structured data', 'Scaling writes past one node needs sharding'],
  ['Key-value (Redis, DynamoDB)', 'Sessions, caches, huge simple lookups', 'No ad-hoc queries'],
  ['Document (MongoDB)', 'Flexible nested records, product catalogues', 'Joins and multi-document transactions are weaker'],
  ['Wide-column (Cassandra)', 'Massive write rates, time series, messages', 'Model tables per query; eventual consistency'],
  ['Search (Elasticsearch)', 'Full-text search, filtering, logs', 'Not a primary store; near-real-time'],
  ['Object storage (S3)', 'Images, video, backups', 'High latency; whole-object access'],
  ['Graph (Neo4j)', 'Relationships, recommendations', 'Hard to shard'],
];

export const SD_CACHING: string[][] = [
  ['Cache-aside', 'App checks cache, loads from DB on a miss, then fills the cache', 'Most common; stale data possible'],
  ['Read-through', 'Cache itself loads from DB on a miss', 'Simpler apps; cache library needed'],
  ['Write-through', 'Write to cache and DB together', 'Always fresh; slower writes'],
  ['Write-back', 'Write to cache, flush to DB later', 'Fast writes; data loss if cache dies'],
  ['Write-around', 'Write to DB only; cache fills on reads', 'Avoids caching rarely read data'],
];

export const SD_PATTERNS: string[][] = [
  ['Too much read traffic', 'Cache, read replicas, CDN'],
  ['Too much write traffic', 'Sharding, queues to smooth bursts, LSM stores'],
  ['Spiky or slow work', 'Message queue + workers, backpressure'],
  ['One dependency keeps failing', 'Timeouts, retries with backoff + jitter, circuit breaker'],
  ['Need to find things fast', 'Indexes, inverted index (search)'],
  ['Users far from servers', 'CDN, multi-region, geo-DNS'],
  ['Duplicate requests', 'Idempotency keys, deduplication'],
  ['Hot key / hot shard', 'Key salting, local cache, split the key'],
  ['Cross-service consistency', 'Saga, outbox pattern, idempotent consumers'],
];

export const SD_CAP: string[][] = [
  ['Consistent + Partition-tolerant (CP)', 'Refuses some requests during a partition', 'etcd, ZooKeeper, HBase'],
  ['Available + Partition-tolerant (AP)', 'Answers, maybe with stale data; reconciles later', 'Cassandra, DynamoDB, CouchDB'],
  ['Quorum rule', 'R + W > N gives strong reads', 'N=3, R=2, W=2'],
];
