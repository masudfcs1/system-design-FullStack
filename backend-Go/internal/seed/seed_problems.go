package seed

import (
	"context"
	"encoding/json"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/studio"
)

type problemSeed struct {
	Slug, Title, Category, Summary, Description, Editorial string
	Kind                                                   db.ProblemKind
	Difficulty                                             db.Difficulty
	XP                                                     int
	BusinessReq, FuncReq, NonFuncReq, Constraints, Concepts []string
	Traffic                                                map[string]interface{}
	Hints                                                  []string
	CodeExamples                                           map[string]string
}

func seedHLDProblems(ctx context.Context, client *db.PrismaClient, studentID string) {
	items := []problemSeed{
		{
			Slug: "design-url-shortener", Title: "Design a URL Shortener", Kind: db.ProblemKindHld, Difficulty: db.DifficultyEasy, Category: "Scalability", XP: 120,
			Summary: "Build a globally low-latency link shortening & redirect service handling 100K read QPS.",
			Description: "Design a highly available URL shortening service like bit.ly or TinyURL that converts long URLs into compact 7-character aliases and redirects users with <20ms latency while tracking click analytics asynchronously.",
			BusinessReq: []string{"100M new URLs shortened per month", "100:1 read-to-write ratio", "5-year link retention"},
			FuncReq: []string{"Shorten long URL to unique 7-char alias", "Custom alias & expiration TTL support", "HTTP 301/302 redirect on GET /{shortCode}", "Async click analytics"},
			NonFuncReq: []string{"99.99% availability", "p99 redirect latency < 20ms", "No short-code collisions"},
			Traffic: map[string]interface{}{"dau": "50M", "writeQps": "40 req/s", "readQps": "4,000 - 100,000 peak req/s", "storage5Yr": "~15 TB"},
			Constraints: []string{"Short code length <= 7 chars ([a-zA-Z0-9])", "Prevent hot-key DB exhaustion on viral links"},
			Concepts: []string{"Base62 Encoding", "Cache-Aside Redis", "Consistent Hashing", "Async Analytics"},
			Hints: []string{
				"Start by defining the REST endpoints: POST /api/v1/urls and GET /{shortCode} (302 vs 301 caching implications).",
				"Think about unique short-code generation: MD5 truncation risks collisions; Base62 on an auto-increment/Snowflake counter or a pre-generated Key Generation Service (KGS) avoids collision checks.",
				"Because the workload is 100:1 read-heavy, index the shortCode column with a B-Tree/Hash index and consider read replicas.",
				"Introduce Redis Cluster with allkeys-lru to serve the top 20% hot URLs in <2ms without hitting the database.",
				"Decouple click-tracking analytics using Kafka -> ClickHouse/Data Lake so redirect latency never waits on analytics writes.",
			},
			Editorial: "## Reference Architecture\n1. **Ingress**: GeoDNS + CDN/API Gateway with rate limiting.\n2. **ID Generation**: Distributed range allocator or KGS pre-populating unused keys in Redis.\n3. **Read Path**: App Servers check Redis Cluster first (95%+ hit rate), falling back to sharded PostgreSQL/Cassandra.\n4. **Analytics**: Publish click events asynchronously to Kafka so redirects remain sub-20ms.",
		},
		{
			Slug: "design-whatsapp", Title: "Design WhatsApp", Kind: db.ProblemKindHld, Difficulty: db.DifficultyMedium, Category: "Real-Time Systems", XP: 180,
			Summary: "Design a real-time 1:1 and group messaging platform with offline queues and delivery receipts.",
			Description: "Architect a low-latency encrypted messaging system supporting 1-on-1 chats, group chats up to 1,000 members, online presence indicators, and reliable offline message delivery.",
			BusinessReq: []string{"1B DAU, 100B messages/day", "Zero message loss for offline users"},
			FuncReq: []string{"1:1 real-time messaging", "Group chat fan-out", "Sent / Delivered / Read receipts", "Online/Last-Seen presence"},
			NonFuncReq: []string{"Message delivery < 100ms", "End-to-end encryption friendly", "Ordered message history per chat"},
			Traffic: map[string]interface{}{"dau": "1B", "messagesPerSec": "~1.15M avg / 3.5M peak", "concurrentWS": "50M+ connections"},
			Constraints: []string{"Maintain persistent stateful WebSocket connections across edge gateways", "Handle mobile network drops gracefully"},
			Concepts: []string{"WebSockets", "Stateful Connection Registry", "Cassandra", "Presence Heartbeats"},
			Hints: []string{
				"HTTP polling wastes battery and bandwidth; use persistent WebSockets terminated at stateful Chat Gateway servers.",
				"Map userId -> chatGatewayHost in a fast in-memory session directory (Redis) so gateway A can forward messages to gateway B.",
				"Store chat messages partitioned by chat_id with time-ordered clustering keys (Cassandra / ScyllaDB) for fast recent-message pagination.",
				"Queue undelivered messages for offline recipients in an inbox queue and trigger APNs/FCM push notifications.",
				"Throttle presence heartbeats (last-seen) using debounced updates in Redis so idle chatter doesn't overload databases.",
			},
			Editorial: "Use Edge WebSocket Gateways registered in Redis, routing messages via internal gRPC/Kafka buses to the recipient's gateway or offline inbox store in Cassandra.",
		},
		{
			Slug: "design-youtube", Title: "Design YouTube", Kind: db.ProblemKindHld, Difficulty: db.DifficultyHard, Category: "Cloud Architecture", XP: 240,
			Summary: "Design a global video upload, DAG transcoding, and adaptive bitrate streaming platform.",
			Description: "Build an end-to-end video platform where creators upload multi-GB raw videos that are chunked, transcoded into HLS/DASH bitrates, and streamed smoothly to millions of concurrent viewers worldwide.",
			BusinessReq: []string{"500 hours of video uploaded/min", "5B video views/day"},
			FuncReq: []string{"Resumable chunked video upload", "Multi-resolution transcoding (360p-4K)", "Adaptive Bitrate Streaming (HLS/DASH)", "Search & metadata"},
			NonFuncReq: []string{"Zero buffering via CDN edge delivery", "Durable raw & encoded video storage"},
			Traffic: map[string]interface{}{"uploadBandwidth": "50+ Gbps", "egressBandwidth": "Multi-Tbps via CDN", "storage": "Exabyte scale"},
			Constraints: []string{"Never proxy multi-GB video uploads through API servers", "Isolate failed transcode chunks"},
			Concepts: []string{"Presigned S3 Uploads", "DAG Transcoding Pipeline", "HLS/DASH", "Multi-CDN"},
			Hints: []string{
				"Use direct-to-Object-Storage multipart presigned URLs so upload bytes bypass application servers.",
				"Split videos into GOP segments and process resolutions in parallel using a Kafka-driven worker DAG.",
				"Separate hot metadata (MySQL/Vitess + Redis) from immutable video segments in Object Storage.",
				"Serve video chunks exclusively through globally distributed CDN PoPs with origin shielding.",
				"Index video titles/tags asynchronously into Elasticsearch for low-latency search.",
			},
			Editorial: "Separate the control plane (API Gateway, Metadata DB, Redis) from the data plane (Presigned S3 upload -> Kafka -> Transcode Workers -> S3 -> Global CDN).",
		},
		{
			Slug: "design-instagram", Title: "Design Instagram", Kind: db.ProblemKindHld, Difficulty: db.DifficultyMedium, Category: "Scalability", XP: 180,
			Summary: "Architect photo/reel sharing, follower feeds, celebrity fan-out, and media CDN delivery.",
			Description: "Design a visual social platform supporting photo uploads, follow graphs, hybrid home-timeline generation, likes/comments, and explore discovery.",
			BusinessReq: []string{"500M DAU", "100M photos uploaded/day"},
			FuncReq: []string{"Upload & filter images", "Follow/unfollow users", "Home timeline feed", "Likes & comments"},
			NonFuncReq: []string{"Feed load < 200ms", "High read availability (eventual consistency OK for feed)"},
			Traffic: map[string]interface{}{"readQps": "250K RPS", "writeQps": "5K RPS"},
			Constraints: []string{"Handle celebrities with 100M+ followers without fan-out storms"},
			Concepts: []string{"Hybrid Fan-out", "Redis Sorted Sets", "Object Storage + CDN", "Graph Partitioning"},
			Hints: []string{
				"Store images in Object Storage fronted by a CDN; store only metadata and CDN URLs in databases.",
				"Use a relational or sharded graph store for user follow relationships.",
				"Pre-compute home feeds in Redis (fan-out on write) for normal users.",
				"Switch to fan-out on read (pull & merge at read time) for celebrity accounts to avoid 100M Redis writes per post.",
				"Shard post & comment tables by post_id or user_id and cache hot counts in Redis.",
			},
			Editorial: "Combine hybrid fan-out (push for regular accounts, pull-merge for mega-influencers) with CDN-backed Object Storage and Redis timeline caches.",
		},
		{
			Slug: "design-twitter-x", Title: "Design Twitter / X", Kind: db.ProblemKindHld, Difficulty: db.DifficultyMedium, Category: "Distributed Systems", XP: 190,
			Summary: "Design real-time microblogging timelines, trending topics, and full-text tweet search.",
			Description: "Architect a high-throughput microblogging service supporting posting, timeline generation, real-time hashtag trends, and instant search across billions of posts.",
			BusinessReq: []string{"300M DAU", "600M tweets/day"},
			FuncReq: []string{"Post tweets with media", "Home & User timelines", "Search tweets", "Trending hashtags"},
			NonFuncReq: []string{"Timeline p99 < 250ms", "Trending lag < 60 seconds"},
			Traffic: map[string]interface{}{"timelineReads": "300K QPS", "tweetWrites": "7K avg / 40K peak QPS"},
			Constraints: []string{"Avoid fan-out latency spikes during live global events"},
			Concepts: []string{"Fan-out Service", "Elasticsearch", "Kafka Stream Aggregation", "Redis"},
			Hints: []string{
				"Use Snowflake 64-bit IDs (timestamp + worker + sequence) for naturally time-ordered tweets.",
				"Push new tweet IDs asynchronously via Kafka to a Fan-out Worker pool updating follower Redis timeline lists.",
				"Exclude celebrity tweets from push fan-out and merge them dynamically when reading timelines.",
				"Stream tweets into Elasticsearch for real-time keyword and hashtag search.",
				"Use Kafka + sliding-window Top-K counting (Count-Min Sketch / Redis ZSET) for Trending Topics.",
			},
			Editorial: "Snowflake IDs + Async Kafka Fan-out + Hybrid Redis Timeline Cache + Elasticsearch + Stream Aggregator.",
		},
		{
			Slug: "design-uber", Title: "Design Uber", Kind: db.ProblemKindHld, Difficulty: db.DifficultyHard, Category: "Real-Time Systems", XP: 240,
			Summary: "Design geospatial driver tracking, ETA calculation, surge pricing, and trip matching.",
			Description: "Design a ride-hailing platform ingesting driver GPS coordinates every 4 seconds, matching nearby drivers to riders atomically, and maintaining accurate trip state.",
			BusinessReq: []string{"20M rides/day", "5M active drivers"},
			FuncReq: []string{"Live driver location updates", "Nearby driver discovery", "Atomic ride matching", "Trip lifecycle & ETA"},
			NonFuncReq: []string{"Zero double-booking of drivers", "Location index freshness < 5s"},
			Traffic: map[string]interface{}{"locationWrites": "1.25M GPS pings/sec", "dispatchQps": "15K req/s"},
			Constraints: []string{"High write churn on spatial indexes", "Atomic driver lock during dispatch offer"},
			Concepts: []string{"H3 / Geohash Spatial Index", "Redis Geo", "Distributed Lock", "Kafka"},
			Hints: []string{
				"Partition the map using Uber H3 hexagons or Geohash cells so location updates only touch a localized shard.",
				"Keep ephemeral driver GPS coordinates in an in-memory spatial grid (Redis Geo / sharded spatial nodes) instead of disk-heavy SQL.",
				"Use WebSockets or persistent UDP/HTTP2 streams from driver apps for low-overhead telemetry.",
				"Acquire a short-TTL distributed lock (Redis / etcd) on a driver during the 15-second ride offer window.",
				"Persist durable trip state transitions and billing events in an ACID database + Kafka audit log.",
			},
			Editorial: "Sharded in-memory H3 geospatial index + WebSocket telemetry + atomic dispatch locking + ACID trip ledger.",
		},
		{
			Slug: "design-netflix", Title: "Design Netflix", Kind: db.ProblemKindHld, Difficulty: db.DifficultyHard, Category: "High Availability", XP: 230,
			Summary: "Design a resilient global streaming platform with multi-region active-active failover.",
			Description: "Architect a VOD platform resilient to entire cloud region outages, delivering personalized catalogs and seamless adaptive playback across 250M+ subscribers.",
			BusinessReq: []string{"250M subscribers", "99.99% playback availability"},
			FuncReq: []string{"Catalog browsing & recommendations", "Resume playback across devices", "Adaptive streaming", "Regional failover"},
			NonFuncReq: []string{"Survive full AWS region outage", "Graceful degradation (serve static fallback catalog if personalization fails)"},
			Traffic: map[string]interface{}{"apiQps": "2M+ RPS", "cdnBandwidth": "30+ Tbps peak"},
			Constraints: []string{"Prevent cascading retry storms across microservices"},
			Concepts: []string{"Multi-Region Active-Active", "Circuit Breakers", "Cassandra", "Open Connect CDN"},
			Hints: []string{
				"Use GeoDNS + Edge Zuul/API Gateway to steer subscribers to the nearest healthy region.",
				"Replicate user viewing history across regions asynchronously using Cassandra multi-DC replication.",
				"Wrap personalization and recommendation calls with Circuit Breakers + bulkheads that fall back to cached popular titles.",
				"Offload 99% of video bytes to ISP-embedded CDN appliances (Open Connect).",
				"Run Chaos Engineering fault injection continuously to verify region evacuation.",
			},
			Editorial: "Multi-region active-active control plane with Cassandra cross-region replication, circuit-breaker fallbacks, and edge CDN video delivery.",
		},
		{
			Slug: "design-ecommerce-platform", Title: "Design an E-Commerce Platform", Kind: db.ProblemKindHld, Difficulty: db.DifficultyMedium, Category: "Database Design", XP: 190,
			Summary: "Design product catalog, search, cart, flash-sale inventory locks, and order orchestration.",
			Description: "Build a scalable Amazon-like marketplace ensuring zero overselling during flash sales, fast faceted search, and reliable checkout orchestration.",
			BusinessReq: []string{"100M products", "50K orders/min during flash sales"},
			FuncReq: []string{"Faceted product search", "Shopping cart", "Inventory reservation", "Checkout & order tracking"},
			NonFuncReq: []string{"Strong consistency on inventory decrement", "Sub-100ms catalog browsing"},
			Traffic: map[string]interface{}{"browseQps": "150K RPS", "checkoutQps": "2K RPS"},
			Constraints: []string{"Prevent overselling last remaining stock items under high concurrency"},
			Concepts: []string{"Optimistic Concurrency", "Saga Pattern", "Elasticsearch", "Redis Cart"},
			Hints: []string{
				"Serve product catalog pages from CDN + Redis, syncing updates from DB to Elasticsearch for faceted search.",
				"Store ephemeral shopping carts in Redis / DynamoDB with merge-on-login.",
				"Use atomic conditional updates (`UPDATE inventory SET qty = qty - 1 WHERE id = ? AND qty >= 1`) or Redis Lua reservation with 10-min TTL.",
				"Orchestrate payment + inventory + shipping via an async Saga / Outbox pattern over Kafka.",
				"Add a virtual waiting room / token queue at the API Gateway for viral flash sales.",
			},
			Editorial: "CQRS catalog (Postgres + Elasticsearch + Redis) paired with atomic inventory reservation and Saga-orchestrated checkout.",
		},
		{
			Slug: "design-notification-service", Title: "Design a Notification Service", Kind: db.ProblemKindHld, Difficulty: db.DifficultyMedium, Category: "Messaging", XP: 170,
			Summary: "Design a multi-channel (Push, SMS, Email) delivery engine with priority queues and rate limits.",
			Description: "Architect an extensible notification platform supporting transactional OTPs and bulk marketing campaigns without starving urgent alerts.",
			BusinessReq: []string{"100M notifications/day", "Transactional OTPs delivered < 3s"},
			FuncReq: []string{"Multi-channel (APNs, FCM, SES, Twilio)", "User opt-in preferences", "Template rendering", "Retries & dead-letter handling"},
			NonFuncReq: []string{"Priority isolation (OTP vs Bulk)", "At-least-once delivery with deduplication"},
			Traffic: map[string]interface{}{"avgRps": "1,200/s", "peakCampaignRps": "50,000/s"},
			Constraints: []string{"Respect third-party provider rate limits", "Prevent duplicate alerts on worker retry"},
			Concepts: []string{"Priority Queues", "Kafka", "Idempotency Keys", "Circuit Breakers"},
			Hints: []string{
				"Place an API Gateway + Notification Validator in front of separate Kafka topics for CRITICAL (OTP) vs BULK priorities.",
				"Check user opt-out preferences and frequency caps cached in Redis before dispatching.",
				"Use dedicated worker pools per channel (Email, SMS, Push) so a slow SMS vendor doesn't block Push notifications.",
				"Apply exponential backoff + Dead Letter Queue (DLQ) for failed third-party deliveries.",
				"Track notificationId deduplication keys in Redis to prevent duplicate sends.",
			},
			Editorial: "Priority-isolated Kafka topics, Redis preference/dedup cache, per-provider rate-limited worker pools, and DLQ recovery.",
		},
		{
			Slug: "design-distributed-rate-limiter", Title: "Design a Distributed Rate Limiter", Kind: db.ProblemKindHld, Difficulty: db.DifficultyMedium, Category: "API Design", XP: 170,
			Summary: "Build an edge rate limiter enforcing token-bucket and sliding-window quotas in <2ms.",
			Description: "Design a distributed rate-limiting middleware protecting APIs from abuse, noisy neighbors, and DDoS bursts across dozens of gateway nodes.",
			BusinessReq: []string{"Protect 1M RPS across 50+ gateway nodes", "Dynamic per-tier quota rules"},
			FuncReq: []string{"Rule matching by IP, userId, API key, route", "Token Bucket & Sliding Window algorithms", "429 Retry-After headers"},
			NonFuncReq: []string{"< 2ms p99 latency overhead", "Fail-open option if Redis is degraded"},
			Traffic: map[string]interface{}{"checksPerSec": "1,000,000 RPS"},
			Constraints: []string{"Prevent race conditions during concurrent read-increment-write checks"},
			Concepts: []string{"Token Bucket", "Sliding Window Counter", "Redis Lua Scripts", "Local In-Memory Fallback"},
			Hints: []string{
				"Evaluate rate limit rules directly inside the API Gateway / Reverse Proxy layer before hitting app servers.",
				"Choose Token Bucket for burst tolerance or Sliding Window Counter for strict accuracy with O(1) memory.",
				"Execute check-and-decrement atomically inside Redis using a Lua script to avoid race conditions.",
				"Shard Redis keys by `rate:{ruleId}:{clientKey}` across a Redis Cluster.",
				"Cache rule definitions locally in gateways and fall back to local token buckets if Redis times out.",
			},
			Editorial: "API Gateway middleware executing atomic Redis Lua Sliding-Window / Token-Bucket scripts with local fallback.",
		},
		{
			Slug: "design-payment-system", Title: "Design a Payment System", Kind: db.ProblemKindHld, Difficulty: db.DifficultyExpert, Category: "Security", XP: 280,
			Summary: "Design an ACID, idempotent global payment ledger with outbox events and PSP failover.",
			Description: "Architect a mission-critical payment processing engine ensuring zero double-charges, full auditability, PCI compliance isolation, and reliable reconciliation.",
			BusinessReq: []string{"$10B+ annual volume", "Zero lost or duplicated transactions"},
			FuncReq: []string{"Pay-in & Pay-out flows", "Idempotent retries", "Double-entry ledger", "Webhook delivery & reconciliation"},
			NonFuncReq: []string{"Strict ACID consistency", "PCI-DSS card tokenization isolation", "Audit trail immutability"},
			Traffic: map[string]interface{}{"tps": "5,000 TPS avg / 25,000 TPS peak"},
			Constraints: []string{"Network timeouts with external PSPs must never double-charge customers"},
			Concepts: []string{"Idempotency Keys", "Double-Entry Ledger", "Transactional Outbox", "Reconciliation"},
			Hints: []string{
				"Tokenize card details in a separate PCI vault so core payment services only handle opaque tokens.",
				"Require a client-supplied `Idempotency-Key` stored in PostgreSQL/Redis with unique constraints.",
				"Use an append-only double-entry ledger table (debits == credits) wrapped in ACID transactions.",
				"Use the Transactional Outbox pattern + Kafka so ledger commits and webhook events stay atomic.",
				"Run nightly/hourly settlement reconciliation jobs comparing internal ledger state with PSP settlement files.",
			},
			Editorial: "PCI vault + Idempotent API Gateway + ACID Double-Entry PostgreSQL Ledger + Transactional Outbox + PSP Circuit-Breaker Router.",
		},
		{
			Slug: "design-ride-matching-service", Title: "Design a Ride Matching Service", Kind: db.ProblemKindHld, Difficulty: db.DifficultyHard, Category: "Distributed Systems", XP: 220,
			Summary: "Design real-time supply/demand matching, batching, and surge pricing zones.",
			Description: "Build the core dispatch matching engine pairing riders with optimal drivers while factoring ETA, driver acceptance probability, and regional surge multipliers.",
			BusinessReq: []string{"Match 95% of rides within 5 seconds", "Dynamic surge pricing every 60s"},
			FuncReq: []string{"Spatial candidate search", "ETA ranking", "Sequential/batch offer dispatch", "Surge zone computation"},
			NonFuncReq: []string{"Low dispatch latency", "Fairness & zero duplicate driver assignment"},
			Traffic: map[string]interface{}{"matchRequests": "10K/sec", "surgeUpdates": "Every 30s per city cell"},
			Constraints: []string{"Minimize wasted offers to drivers who are mid-trip or offline"},
			Concepts: []string{"Bipartite Batch Matching", "H3 Hexagons", "Kafka Stream Processing", "Distributed Locks"},
			Hints: []string{
				"Aggregate rider demand and driver supply counts per H3 hexagon in Kafka Streams for real-time surge pricing.",
				"Query candidate drivers within k-ring H3 neighbors from an in-memory spatial index.",
				"Rank candidates using an ETA Matrix service rather than straight-line Haversine distance.",
				"Consider short-window batch matching (e.g., 2s windows) to optimize global rider-driver pairing instead of greedy FIFO.",
				"Use Redis atomic lease locks with TTL so only one dispatch worker offers to a driver at a time.",
			},
			Editorial: "H3 Spatial Grid + Batch Matching Optimizer + ETA Service + Atomic Redis Lease Locks + Kafka Surge Pipeline.",
		},
		{
			Slug: "design-google-drive", Title: "Design Google Drive", Kind: db.ProblemKindHld, Difficulty: db.DifficultyHard, Category: "Database Design", XP: 230,
			Summary: "Design block-level file chunking, deduplication, version history, and multi-device sync.",
			Description: "Architect a cloud file storage and sync platform transferring only modified 4MB blocks, detecting conflicts, and syncing changes across desktop and mobile clients.",
			BusinessReq: []string{"100M users", "10GB average storage per user"},
			FuncReq: []string{"Upload/download files", "Delta block sync", "File versioning", "Permissions sharing"},
			NonFuncReq: []string{"Zero data corruption (SHA-256 block verification)", "Sub-second sync notifications"},
			Traffic: map[string]interface{}{"metadataQps": "50K RPS", "blockTransfer": "Multi-100 Gbps"},
			Constraints: []string{"Avoid re-uploading a 1GB file when only 1MB changed"},
			Concepts: []string{"Chunking & Content-Addressable Storage", "Delta Sync", "Metadata ACID DB", "WebSocket Sync"},
			Hints: []string{
				"Split files on the client into fixed or content-defined chunks (e.g., 4MB) and hash each chunk with SHA-256.",
				"Before uploading a chunk, check if the hash already exists in Block Storage for instant deduplication.",
				"Keep file trees, block manifests, and sharing ACLs in an ACID relational DB (PostgreSQL/Spanner).",
				"Store raw encrypted blocks in Object Storage fronted by Cloud CDN.",
				"Notify online devices of metadata version bumps via WebSocket/long-poll Notification Service.",
			},
			Editorial: "Client-side 4MB SHA-256 chunker -> Block Deduplication API -> Presigned S3 Block Store + ACID Metadata DB + Sync Notification Service.",
		},
		{
			Slug: "design-search-engine", Title: "Design a Search Engine", Kind: db.ProblemKindHld, Difficulty: db.DifficultyExpert, Category: "Distributed Systems", XP: 270,
			Summary: "Design distributed web crawling, inverted index sharding, and PageRank query serving.",
			Description: "Design a web-scale search engine capable of crawling billions of pages, deduplicating content, building partitioned inverted indexes, and serving ranked results in <150ms.",
			BusinessReq: []string{"10B indexed pages", "100K search QPS"},
			FuncReq: []string{"Polite distributed crawler", "HTML parsing & deduplication", "Inverted index build", "Ranked query retrieval"},
			NonFuncReq: []string{"Query latency < 150ms", "Respect robots.txt & crawl politeness"},
			Traffic: map[string]interface{}{"searchQps": "100K RPS", "crawlRate": "3,000 pages/sec"},
			Constraints: []string{"Avoid crawler traps and duplicate URL loops"},
			Concepts: []string{"URL Frontier", "SimHash Deduplication", "Inverted Index", "Scatter-Gather Query"},
			Hints: []string{
				"Design a distributed URL Frontier splitting queues by domain host for politeness and priority.",
				"Use Bloom Filters for seen-URL checks and SimHash for near-duplicate content detection.",
				"Build document-partitioned inverted indexes so every query scatters across shards and merges top-K results.",
				"Cache top 20% head queries in Redis / edge cache to absorb massive query skew.",
				"Separate offline PageRank/ML ranking feature generation from real-time query serving.",
			},
			Editorial: "Polite URL Frontier -> Distributed Crawlers -> Kafka -> Indexers (Document-Sharded Inverted Index) -> Scatter-Gather Query Aggregator + Redis Query Cache.",
		},
		{
			Slug: "design-distributed-job-scheduler", Title: "Design a Distributed Job Scheduler", Kind: db.ProblemKindHld, Difficulty: db.DifficultyHard, Category: "High Availability", XP: 220,
			Summary: "Design a fault-tolerant cron & delayed task execution engine at 100K jobs/minute scale.",
			Description: "Build a distributed scheduling platform executing millions of recurring cron jobs and one-shot delayed tasks with exactly-once semantics, retries, and worker heartbeats.",
			BusinessReq: []string{"10M scheduled jobs", "100K executions/min"},
			FuncReq: []string{"Cron & one-shot scheduling", "Worker lease & heartbeats", "Automatic retry & backoff", "Dead-letter alerting"},
			NonFuncReq: []string{"Schedule drift < 1 second", "No split-brain duplicate execution"},
			Traffic: map[string]interface{}{"dispatchRate": "2K-5K jobs/sec"},
			Constraints: []string{"Handle worker crashes mid-execution without losing or duplicating jobs"},
			Concepts: []string{"Time-Wheel / Sharded Polling", "Fencing Tokens", "Kafka Work Queue", "Idempotency"},
			Hints: []string{
				"Partition jobs by `next_run_bucket` (e.g., minute/second buckets) in PostgreSQL or Cassandra so schedulers scan small windows.",
				"Use leader election or consistent hash ring partitioning across Scheduler nodes to prevent duplicate dispatch.",
				"Push due jobs onto Kafka / SQS so stateless Worker pools scale independently.",
				"Track worker heartbeats and visibility timeouts; issue monotonic fencing tokens on lease acquisition.",
				"Expose Prometheus metrics on queue lag, schedule drift, and retry exhaustion.",
			},
			Editorial: "Time-bucketed Job Store -> Partitioned Scheduler Ring -> Kafka Dispatch Queue -> Lease-Tracked Idempotent Workers + Observability.",
		},
	}

	existingList, _ := client.Problem.FindMany(db.Problem.Kind.Equals(db.ProblemKindHld)).Exec(ctx)
	existingSlugs := make(map[string]bool, len(existingList))
	for _, ep := range existingList {
		existingSlugs[ep.Slug] = true
	}
	if len(existingSlugs) >= len(items) {
		return
	}

	for idx, p := range items {
		if existingSlugs[p.Slug] {
			continue
		}
		biz, _ := json.Marshal(p.BusinessReq)
		fn, _ := json.Marshal(p.FuncReq)
		nfn, _ := json.Marshal(p.NonFuncReq)
		trf, _ := json.Marshal(p.Traffic)
		con, _ := json.Marshal(p.Constraints)
		concp, _ := json.Marshal(p.Concepts)
		starter, _ := json.Marshal(map[string]interface{}{
			"nodes": []studio.CanvasNode{
				{ID: "client-1", Type: "systemNode", Position: map[string]float64{"x": 80, "y": 180}, Data: map[string]interface{}{"componentType": "client", "label": "Client"}},
			},
			"edges": []studio.CanvasEdge{},
		})
		example, _ := json.Marshal(map[string]interface{}{
			"nodes": []studio.CanvasNode{
				{ID: "ex-c", Type: "systemNode", Position: map[string]float64{"x": 60, "y": 160}, Data: map[string]interface{}{"componentType": "client", "label": "Client"}},
				{ID: "ex-gw", Type: "systemNode", Position: map[string]float64{"x": 270, "y": 160}, Data: map[string]interface{}{"componentType": "api-gateway", "label": "API Gateway"}},
				{ID: "ex-app", Type: "systemNode", Position: map[string]float64{"x": 490, "y": 160}, Data: map[string]interface{}{"componentType": "app-server", "label": "Core Service", "config": map[string]interface{}{"replicas": 3}}},
				{ID: "ex-red", Type: "systemNode", Position: map[string]float64{"x": 720, "y": 60}, Data: map[string]interface{}{"componentType": "redis", "label": "Redis Cache"}},
				{ID: "ex-db", Type: "systemNode", Position: map[string]float64{"x": 720, "y": 240}, Data: map[string]interface{}{"componentType": "postgresql", "label": "Primary DB", "config": map[string]interface{}{"replication": true}}},
			},
			"edges": []studio.CanvasEdge{
				{ID: "e1", Source: "ex-c", Target: "ex-gw", Label: "HTTPS"},
				{ID: "e2", Source: "ex-gw", Target: "ex-app", Label: "REST/gRPC"},
				{ID: "e3", Source: "ex-app", Target: "ex-red", Label: "Cache Lookup"},
				{ID: "e4", Source: "ex-app", Target: "ex-db", Label: "Read/Write"},
			},
		})

		created, err := client.Problem.CreateOne(
			db.Problem.Slug.Set(p.Slug),
			db.Problem.Title.Set(p.Title),
			db.Problem.Category.Set(p.Category),
			db.Problem.Summary.Set(p.Summary),
			db.Problem.Description.Set(p.Description),
			db.Problem.Editorial.Set(p.Editorial),
			db.Problem.Kind.Set(p.Kind),
			db.Problem.Difficulty.Set(p.Difficulty),
			db.Problem.XpReward.Set(p.XP),
			db.Problem.BusinessRequirements.Set(db.JSON(biz)),
			db.Problem.FunctionalRequirements.Set(db.JSON(fn)),
			db.Problem.NonFunctionalRequirements.Set(db.JSON(nfn)),
			db.Problem.ExpectedTraffic.Set(db.JSON(trf)),
			db.Problem.Constraints.Set(db.JSON(con)),
			db.Problem.RelatedConcepts.Set(db.JSON(concp)),
			db.Problem.StarterTemplate.Set(db.JSON(starter)),
			db.Problem.ExampleArchitecture.Set(db.JSON(example)),
			db.Problem.TotalSubmissions.Set(140+idx*23),
			db.Problem.AcceptedSubmissions.Set(95+idx*14),
		).Exec(ctx)
		if err != nil {
			continue
		}

		for lvl, hintText := range p.Hints {
			_, _ = client.ProblemHint.CreateOne(
				db.ProblemHint.Problem.Link(db.Problem.ID.Equals(created.ID)),
				db.ProblemHint.Level.Set(lvl+1),
				db.ProblemHint.Title.Set(hintTitle(lvl+1)),
				db.ProblemHint.Content.Set(hintText),
				db.ProblemHint.PenaltyPct.Set(5),
			).Exec(ctx)
		}

		// Seed a couple sample accepted submissions for student
		if studentID != "" && idx < 4 {
			det := studio.ValidateArchitecture([]studio.CanvasNode{
				{ID: "c", Type: "systemNode", Data: map[string]interface{}{"componentType": "client"}},
				{ID: "gw", Type: "systemNode", Data: map[string]interface{}{"componentType": "api-gateway"}},
				{ID: "app", Type: "systemNode", Data: map[string]interface{}{"componentType": "app-server", "config": map[string]interface{}{"replicas": 3}}},
				{ID: "red", Type: "systemNode", Data: map[string]interface{}{"componentType": "redis"}},
				{ID: "db", Type: "systemNode", Data: map[string]interface{}{"componentType": "postgresql", "config": map[string]interface{}{"replication": true}}},
			}, []studio.CanvasEdge{{ID: "e1", Source: "c", Target: "gw"}, {ID: "e2", Source: "gw", Target: "app"}, {ID: "e3", Source: "app", Target: "red"}, {ID: "e4", Source: "app", Target: "db"}}, "HLD")
			detJSON, _ := json.Marshal(det)
			_, _ = client.ProblemSubmission.CreateOne(
				db.ProblemSubmission.Problem.Link(db.Problem.ID.Equals(created.ID)),
				db.ProblemSubmission.User.Link(db.User.ID.Equals(studentID)),
				db.ProblemSubmission.DesignJSON.Set(db.JSON(example)),
				db.ProblemSubmission.Score.Set(88),
				db.ProblemSubmission.DeterministicReport.Set(db.JSON(detJSON)),
				db.ProblemSubmission.Status.Set("ACCEPTED"),
				db.ProblemSubmission.XpEarned.Set(p.XP),
			).Exec(ctx)
		}
	}
}

func hintTitle(level int) string {
	switch level {
	case 1:
		return "APIs & Core Requirements"
	case 2:
		return "Data Modeling & Core Algorithm"
	case 3:
		return "Database Scaling & Indexing"
	case 4:
		return "Caching & Latency Optimization"
	default:
		return "Replication, Async Pipelines & Edge Cases"
	}
}

func seedLLDProblems(ctx context.Context, client *db.PrismaClient) {
	items := []problemSeed{
		{
			Slug: "lld-parking-lot", Title: "Parking Lot System (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyEasy, Category: "Object-Oriented Design", XP: 120,
			Summary: "Design multi-floor spot allocation, pricing strategies, and entry/exit gates.",
			Description: "Model an extensible Parking Lot supporting Compact, Large, Handicap, and EV spots, multiple entry/exit panels, and pluggable hourly/flat pricing strategies.",
			FuncReq: []string{"Park & unpark vehicles by size", "Track available spots per floor", "Compute parking fee via Strategy pattern", "Thread-safe spot assignment"},
			Concepts: []string{"Strategy Pattern", "Factory Pattern", "Singleton", "Concurrency Locks"},
			Hints: []string{
				"Identify core entities: ParkingLot, ParkingFloor, ParkingSpot, Vehicle, Ticket, Payment.",
				"Use an abstract/interface ParkingSpot or SpotType enum paired with a FeeStrategy interface.",
				"Prevent concurrent spot double-allocation with per-floor or per-spot mutexes.",
			},
			Editorial: "Use Strategy for FeeCalculation, Factory for Vehicle/Spot creation, and concurrent locks per floor display board.",
			CodeExamples: map[string]string{
				"typescript": "interface FeeStrategy {\n  calculate(durationMinutes: number, vehicleType: VehicleType): number;\n}\nclass HourlyFeeStrategy implements FeeStrategy {\n  calculate(mins: number, type: VehicleType) { return Math.ceil(mins / 60) * (type === 'TRUCK' ? 8 : 4); }\n}",
				"go": "type FeeStrategy interface {\n  Calculate(minutes int, vehicleType string) float64\n}\ntype HourlyFee struct{}\nfunc (h HourlyFee) Calculate(mins int, vt string) float64 {\n  hours := float64((mins + 59) / 60)\n  if vt == \"TRUCK\" { return hours * 8 }\n  return hours * 4\n}",
				"python": "from abc import ABC, abstractmethod\nclass FeeStrategy(ABC):\n    @abstractmethod\n    def calculate(self, minutes: int, vehicle_type: str) -> float: ...",
				"java": "public interface FeeStrategy {\n    double calculate(long minutes, VehicleType type);\n}",
			},
		},
		{
			Slug: "lld-elevator-system", Title: "Elevator System (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyMedium, Category: "State & Concurrency", XP: 160,
			Summary: "Design multi-elevator scheduling (SCAN/LOOK), state machines, and hall/cab buttons.",
			Description: "Model an elevator controller dispatching N elevators across M floors using pluggable scheduling strategies and explicit elevator state transitions.",
			FuncReq: []string{"Handle internal & external requests", "Elevator state machine (IDLE, MOVING_UP, MOVING_DOWN, MAINTENANCE)", "Pluggable dispatcher (SCAN / Nearest)"},
			Concepts: []string{"State Pattern", "Strategy Pattern", "Observer Pattern"},
			Hints: []string{"Separate ElevatorCar state from ElevatorDispatcher scheduling logic.", "Use PriorityQueues (min-heap for UP, max-heap for DOWN) to implement SCAN."},
			Editorial: "State pattern handles door/motion invariants while a Dispatcher strategy assigns hall calls to optimal cars.",
			CodeExamples: map[string]string{
				"typescript": "enum Direction { UP = 'UP', DOWN = 'DOWN', IDLE = 'IDLE' }\ninterface DispatchStrategy { selectElevator(cars: Elevator[], req: HallRequest): Elevator; }",
				"go": "type Direction string\nconst ( Up Direction = \"UP\"; Down Direction = \"DOWN\"; Idle Direction = \"IDLE\" )",
				"python": "class DispatchStrategy(ABC):\n    @abstractmethod\n    def select(self, elevators, request): ...",
				"java": "public interface DispatchStrategy { Elevator select(List<Elevator> cars, Request req); }",
			},
		},
		{
			Slug: "lld-library-management", Title: "Library Management System (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyEasy, Category: "Object-Oriented Design", XP: 110,
			Summary: "Model catalog indexing, book copies (BookItem), member checkouts, reservations, and fines.",
			Description: "Design a library management system distinguishing abstract Book metadata from physical BookItem barcodes, supporting reservations and overdue notifications.",
			FuncReq: []string{"Search by title/author/ISBN", "Checkout & return BookItem", "Reservation queue & overdue fines"},
			Concepts: []string{"Repository Pattern", "Observer Pattern", "Composition"},
			Hints: []string{"Separate Book (title/ISBN) from BookItem (barcode/rack/status).", "Use Observer to notify members when a reserved book is returned."},
			Editorial: "Clean separation between BookCatalog, BookItem inventory, LendingService, and FineCalculator.",
			CodeExamples: map[string]string{
				"typescript": "class BookItem { constructor(public barcode: string, public bookId: string, public status: 'AVAILABLE' | 'LOANED' | 'RESERVED') {} }",
				"go": "type BookItem struct { Barcode string; BookID string; Status string }",
				"python": "class BookItem:\n    def __init__(self, barcode: str, book_id: str): self.barcode = barcode; self.book_id = book_id",
				"java": "public class BookItem { private String barcode; private BookStatus status; }",
			},
		},
		{
			Slug: "lld-chess-game", Title: "Chess Game Engine (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyHard, Category: "Design Patterns", XP: 200,
			Summary: "Design polymorphic pieces, board validation, check/checkmate detection, and undoable moves.",
			Description: "Build an object-oriented Chess engine supporting move validation per piece, turn enforcement, special moves (castling, promotion), and move history.",
			FuncReq: []string{"Polymorphic Piece.canMove(board, from, to)", "Check & Checkmate verification", "Move history stack (Command pattern)"},
			Concepts: []string{"Command Pattern", "Polymorphism", "Template Method"},
			Hints: []string{"Represent each Piece subclass with its own movement vector rules.", "Use the Command pattern for Move objects to support undo/replay cleanly."},
			Editorial: "Board + Spot + abstract Piece subclasses + Move Command stack.",
			CodeExamples: map[string]string{
				"typescript": "abstract class Piece { constructor(public color: 'WHITE' | 'BLACK') {} abstract canMove(board: Board, from: Spot, to: Spot): boolean; }",
				"go": "type Piece interface { Color() string; CanMove(b *Board, from, to Spot) bool }",
				"python": "class Piece(ABC):\n    @abstractmethod\n    def can_move(self, board, start, end) -> bool: ...",
				"java": "public abstract class Piece { public abstract boolean canMove(Board board, Spot start, Spot end); }",
			},
		},
		{
			Slug: "lld-food-delivery", Title: "Food Delivery System (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyMedium, Category: "Object-Oriented Design", XP: 160,
			Summary: "Design restaurants, carts, order state machine, courier assignment, and live notifications.",
			Description: "Model a DoorDash/UberEats core domain handling menus, cart pricing decorators, order lifecycle, and courier matching.",
			FuncReq: []string{"Restaurant & Menu search", "Cart with promo/tax decorators", "Order state transitions", "Courier dispatch"},
			Concepts: []string{"Decorator Pattern", "State Pattern", "Observer Pattern"},
			Hints: []string{"Use Decorator for pricing add-ons, delivery fees, and promo discounts.", "Emit order status events to Customer and Restaurant observers."},
			Editorial: "OrderManager + PricingDecorator + CourierMatcher + NotificationObserver.",
			CodeExamples: map[string]string{
				"typescript": "interface OrderPricing { total(): number; }\nclass PromoDiscountDecorator implements OrderPricing { constructor(private inner: OrderPricing, private pct: number) {} total() { return this.inner.total() * (1 - this.pct); } }",
				"go": "type Pricing interface { Total() float64 }",
				"python": "class OrderState(Enum): CREATED=1; PREPARING=2; PICKED_UP=3; DELIVERED=4",
				"java": "public interface OrderObserver { void onStatusChange(Order order); }",
			},
		},
		{
			Slug: "lld-atm", Title: "ATM Machine (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyMedium, Category: "State & Concurrency", XP: 150,
			Summary: "Model ATM State machine and Chain of Responsibility cash note dispenser.",
			Description: "Design an ATM supporting card insertion, PIN verification, balance inquiry, and dispensing cash across $100/$50/$20/$10 cassettes.",
			FuncReq: []string{"Explicit ATM State machine", "Chain of Responsibility note dispenser", "Atomic account debit"},
			Concepts: []string{"State Pattern", "Chain of Responsibility"},
			Hints: []string{"Model IdleState, HasCardState, PinVerifiedState, DispenseState.", "Chain cash handlers ($100 -> $50 -> $20) so notes dispense greedily."},
			Editorial: "State pattern prevents invalid operations out of order; Chain of Responsibility handles denomination dispensing.",
			CodeExamples: map[string]string{
				"typescript": "abstract class CashDispenser { constructor(protected next?: CashDispenser) {} abstract dispense(amount: number): void; }",
				"go": "type CashDispenser interface { SetNext(CashDispenser); Dispense(amount int) error }",
				"python": "class CashDispenser(ABC):\n    def set_next(self, nxt): self.next = nxt",
				"java": "public abstract class CashDispenser { protected CashDispenser next; }",
			},
		},
		{
			Slug: "lld-hotel-booking", Title: "Hotel Booking System (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyMedium, Category: "Object-Oriented Design", XP: 160,
			Summary: "Design room inventory, date-range availability locks, pricing, and cancellations.",
			Description: "Model multi-branch hotels, room categories, date-range reservations without double-booking, and dynamic seasonal pricing.",
			FuncReq: []string{"Search available rooms by date range", "Reserve with optimistic/pessimistic lock", "Cancellation refund rules"},
			Concepts: []string{"Strategy Pattern", "Repository Pattern", "Concurrency Control"},
			Hints: []string{"Index RoomReservation intervals and validate overlap: `startA < endB && startB < endA`.", "Apply Strategy for seasonal vs weekend pricing."},
			Editorial: "BookingService checks interval overlaps inside a transaction and delegates pricing to RateStrategy.",
			CodeExamples: map[string]string{
				"typescript": "function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) { return aStart < bEnd && bStart < aEnd; }",
				"go": "func Overlaps(aStart, aEnd, bStart, bEnd time.Time) bool { return aStart.Before(bEnd) && bStart.Before(aEnd) }",
				"python": "def overlaps(a_s, a_e, b_s, b_e): return a_s < b_e and b_s < a_e",
				"java": "boolean overlaps(LocalDate aS, LocalDate aE, LocalDate bS, LocalDate bE) { return aS.isBefore(bE) && bS.isBefore(aE); }",
			},
		},
		{
			Slug: "lld-movie-ticket-booking", Title: "Movie Ticket Booking (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyMedium, Category: "State & Concurrency", XP: 170,
			Summary: "Design theater screens, seat locking with TTL expiry, and payment confirmation.",
			Description: "Architect a BookMyShow-style seat reservation system ensuring two users cannot confirm the same seat simultaneously.",
			FuncReq: []string{"Browse shows by city/cinema", "Temporarily hold seats (10-min TTL)", "Confirm booking on payment success"},
			Concepts: []string{"Seat Lock Manager", "State Pattern", "Facade Pattern"},
			Hints: []string{"Track ShowSeat statuses: AVAILABLE, LOCKED (with expiresAt), BOOKED.", "Use a SeatLockProvider with TTL expiration."},
			Editorial: "BookingFacade coordinates ShowService, SeatLockManager, and PaymentService.",
			CodeExamples: map[string]string{
				"typescript": "interface SeatLockProvider { lockSeats(showId: string, seatIds: string[], userId: string, ttlSec: number): boolean; }",
				"go": "type SeatLockProvider interface { LockSeats(showID string, seats []string, userID string, ttl time.Duration) error }",
				"python": "class SeatStatus(Enum): AVAILABLE=1; LOCKED=2; BOOKED=3",
				"java": "public interface SeatLockProvider { void lockSeats(Show show, List<Seat> seats, String user); }",
			},
		},
		{
			Slug: "lld-splitwise", Title: "Splitwise Expense Sharing (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyMedium, Category: "Algorithms & OOP", XP: 160,
			Summary: "Design Equal, Exact, and Percentage splits plus minimum-transaction debt simplification.",
			Description: "Model expense groups, split validation strategies, balance sheets, and a greedy net-balance settlement algorithm.",
			FuncReq: []string{"Add expenses (EQUAL, EXACT, PERCENT)", "Group & pairwise balance lookup", "Debt simplification algorithm"},
			Concepts: []string{"Strategy + Factory", "Greedy Graph Simplification"},
			Hints: []string{"Use SplitFactory + SplitValidator per split type.", "Compute net balance per user; match max creditor with max debtor greedily."},
			Editorial: "ExpenseManager validates via SplitStrategy and simplifies net balances using a min/max heap.",
			CodeExamples: map[string]string{
				"typescript": "interface SplitValidator { validate(totalCents: number, splits: Split[]): boolean; }",
				"go": "type SplitValidator interface { Validate(totalCents int64, splits []Split) error }",
				"python": "class SplitValidator(ABC):\n    @abstractmethod\n    def validate(self, total_cents: int, splits: list) -> bool: ...",
				"java": "public interface SplitValidator { boolean validate(long totalCents, List<Split> splits); }",
			},
		},
		{
			Slug: "lld-notification-framework", Title: "Notification Framework (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyEasy, Category: "Design Patterns", XP: 120,
			Summary: "Design an extensible plugin-based Notification SDK supporting Email, SMS, Slack, and Push.",
			Description: "Build a SOLID-compliant notification dispatcher allowing new delivery channels and retry decorators to be added without modifying core code.",
			FuncReq: []string{"Channel interface (Email, SMS, Push)", "Retry & Logging decorators", "Template engine"},
			Concepts: []string{"Open/Closed Principle", "Decorator Pattern", "Adapter Pattern"},
			Hints: []string{"Define a minimal `NotificationChannel.send(msg)` interface.", "Wrap channels with RetryChannelDecorator for uniform backoff."},
			Editorial: "Adapter wraps vendor SDKs; Decorator layers retry/metrics; Dispatcher routes by channel preference.",
			CodeExamples: map[string]string{
				"typescript": "interface NotificationChannel { send(recipient: string, payload: Message): Promise<void>; }",
				"go": "type NotificationChannel interface { Send(ctx context.Context, recipient string, msg Message) error }",
				"python": "class NotificationChannel(ABC):\n    @abstractmethod\n    def send(self, recipient: str, msg: dict): ...",
				"java": "public interface NotificationChannel { void send(String recipient, Message msg); }",
			},
		},
		{
			Slug: "lld-logging-framework", Title: "Logging Framework (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyEasy, Category: "Design Patterns", XP: 120,
			Summary: "Design thread-safe log levels, Chain-of-Responsibility filtering, and pluggable sinks.",
			Description: "Architect a structured logging library supporting DEBUG/INFO/WARN/ERROR levels, JSON/Console formatters, and Console/File/Remote sinks.",
			FuncReq: []string{"Singleton/Factory Logger", "Chain of Responsibility by LogLevel", "Multiple LogAppenders (Console, File, HTTP)"},
			Concepts: []string{"Chain of Responsibility", "Observer / Appender", "Singleton"},
			Hints: []string{"Decouple LogFormatter from LogSink/Appender.", "Ensure thread-safe async buffering for file/network sinks."},
			Editorial: "Logger -> LevelFilterChain -> Formatter -> Thread-safe Sink Appenders.",
			CodeExamples: map[string]string{
				"typescript": "interface LogSink { write(level: LogLevel, formatted: string): void; }",
				"go": "type LogSink interface { Write(level int, record []byte) error }",
				"python": "class LogSink(ABC):\n    @abstractmethod\n    def write(self, level: int, message: str): ...",
				"java": "public interface LogAppender { void append(LogEvent event); }",
			},
		},
		{
			Slug: "lld-rate-limiter", Title: "Rate Limiter Library (LLD)", Kind: db.ProblemKindLld, Difficulty: db.DifficultyMedium, Category: "Design Patterns", XP: 160,
			Summary: "Design Token Bucket, Leaky Bucket, and Sliding Window Log algorithms behind one interface.",
			Description: "Create an extensible in-process Rate Limiter SDK supporting multiple eviction/throttling algorithms and thread-safe per-client buckets.",
			FuncReq: []string{"Uniform `allowRequest(clientKey): bool` interface", "Token Bucket & Sliding Window implementations", "Thread-safe bucket store"},
			Concepts: []string{"Strategy Pattern", "Factory Pattern", "Concurrency"},
			Hints: []string{"Expose `RateLimiter.allow(key)` and inject the algorithm via Strategy.", "Lazily refill tokens based on elapsed `now - lastRefill` instead of background timers."},
			Editorial: "Strategy interface `RateLimiterStrategy` with lazy-refill TokenBucket and ring-buffer SlidingWindow.",
			CodeExamples: map[string]string{
				"typescript": "interface RateLimiter { allowRequest(key: string): boolean; }",
				"go": "type RateLimiter interface { Allow(key string) bool }",
				"python": "class RateLimiter(ABC):\n    @abstractmethod\n    def allow(self, key: str) -> bool: ...",
				"java": "public interface RateLimiter { boolean allowRequest(String key); }",
			},
		},
	}

	existingList, _ := client.Problem.FindMany(db.Problem.Kind.Equals(db.ProblemKindLld)).Exec(ctx)
	existingSlugs := make(map[string]bool, len(existingList))
	for _, ep := range existingList {
		existingSlugs[ep.Slug] = true
	}
	if len(existingSlugs) >= len(items) {
		return
	}

	for _, p := range items {
		if existingSlugs[p.Slug] {
			continue
		}
		fn, _ := json.Marshal(p.FuncReq)
		concp, _ := json.Marshal(p.Concepts)
		codes, _ := json.Marshal(p.CodeExamples)
		starter, _ := json.Marshal(map[string]interface{}{
			"nodes": []studio.CanvasNode{
				{ID: "uml-1", Type: "umlNode", Position: map[string]float64{"x": 140, "y": 140}, Data: map[string]interface{}{"componentType": "uml-interface", "label": "CoreStrategy", "config": map[string]interface{}{"stereotype": "interface", "methods": []string{"+ execute(): Result"}}}},
				{ID: "uml-2", Type: "umlNode", Position: map[string]float64{"x": 460, "y": 140}, Data: map[string]interface{}{"componentType": "uml-class", "label": "DomainService", "config": map[string]interface{}{"stereotype": "service", "fields": []string{"- strategy: CoreStrategy"}, "methods": []string{"+ handle(): void"}}}},
			},
			"edges": []studio.CanvasEdge{
				{ID: "e-uml-1", Source: "uml-2", Target: "uml-1", Label: "uses (Composition)"},
			},
		})

		created, err := client.Problem.CreateOne(
			db.Problem.Slug.Set(p.Slug),
			db.Problem.Title.Set(p.Title),
			db.Problem.Category.Set(p.Category),
			db.Problem.Summary.Set(p.Summary),
			db.Problem.Description.Set(p.Description),
			db.Problem.Editorial.Set(p.Editorial),
			db.Problem.Kind.Set(p.Kind),
			db.Problem.Difficulty.Set(p.Difficulty),
			db.Problem.XpReward.Set(p.XP),
			db.Problem.FunctionalRequirements.Set(db.JSON(fn)),
			db.Problem.RelatedConcepts.Set(db.JSON(concp)),
			db.Problem.CodeExamples.Set(db.JSON(codes)),
			db.Problem.StarterTemplate.Set(db.JSON(starter)),
			db.Problem.ExampleArchitecture.Set(db.JSON(starter)),
			db.Problem.TotalSubmissions.Set(60),
			db.Problem.AcceptedSubmissions.Set(44),
		).Exec(ctx)
		if err != nil {
			continue
		}
		for lvl, hintText := range p.Hints {
			_, _ = client.ProblemHint.CreateOne(
				db.ProblemHint.Problem.Link(db.Problem.ID.Equals(created.ID)),
				db.ProblemHint.Level.Set(lvl+1),
				db.ProblemHint.Title.Set(hintTitle(lvl+1)),
				db.ProblemHint.Content.Set(hintText),
				db.ProblemHint.PenaltyPct.Set(5),
			).Exec(ctx)
		}
	}
}
