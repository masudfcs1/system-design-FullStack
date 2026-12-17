package seed

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/studio"
)

type top100Spec struct {
	Rank       int
	Slug       string
	Title      string
	Kind       db.ProblemKind
	Difficulty db.Difficulty
	Category   string
	Companies  []string
	Tags       []string
	Summary    string
}

func seedTop100Catalog(ctx context.Context, client *db.PrismaClient) {
	// 1. Tag the original 27 problems with company lists & ranks 1..27
	baseMeta := []struct {
		Rank      int
		Slug      string
		Companies []string
		Tags      []string
	}{
		{1, "design-url-shortener", []string{"Google", "Amazon", "Meta", "Microsoft"}, []string{"Base62", "Redis", "Hashing"}},
		{2, "design-whatsapp", []string{"Meta", "Google", "Discord", "Slack"}, []string{"WebSockets", "Cassandra", "Presence"}},
		{3, "design-youtube", []string{"Google", "Netflix", "Amazon", "Spotify"}, []string{"Streaming", "CDN", "Transcoding"}},
		{4, "design-instagram", []string{"Meta", "Google", "TikTok"}, []string{"Fan-out", "CDN", "Feed"}},
		{5, "design-twitter-x", []string{"Twitter / X", "Meta", "LinkedIn"}, []string{"Snowflake ID", "Kafka", "Search"}},
		{6, "design-uber", []string{"Uber", "Google", "DoorDash", "Lyft"}, []string{"Geospatial", "H3", "Dispatch"}},
		{7, "design-netflix", []string{"Netflix", "Amazon", "Apple"}, []string{"Multi-Region", "Circuit Breaker", "CDN"}},
		{8, "design-ecommerce-platform", []string{"Amazon", "Shopify", "Meta"}, []string{"Inventory Lock", "Saga", "Elasticsearch"}},
		{9, "design-notification-service", []string{"Amazon", "Uber", "Stripe", "Airbnb"}, []string{"Priority Queue", "Kafka", "Idempotency"}},
		{10, "design-distributed-rate-limiter", []string{"Cloudflare", "Stripe", "Google", "Amazon"}, []string{"Token Bucket", "Redis Lua", "API Gateway"}},
		{11, "design-payment-system", []string{"Stripe", "Amazon", "Uber", "Robinhood"}, []string{"ACID Ledger", "Outbox", "Idempotency"}},
		{12, "design-ride-matching-service", []string{"Uber", "DoorDash", "Google"}, []string{"Bipartite Match", "Geohash", "Redis Geo"}},
		{13, "design-google-drive", []string{"Google", "Dropbox", "Microsoft", "Apple"}, []string{"Chunking", "Delta Sync", "Object Storage"}},
		{14, "design-search-engine", []string{"Google", "Microsoft", "Amazon"}, []string{"Crawler", "Inverted Index", "PageRank"}},
		{15, "design-distributed-job-scheduler", []string{"Google", "Uber", "Datadog", "Airbnb"}, []string{"Cron", "Fencing Token", "Kafka"}},
		{16, "lld-parking-lot", []string{"Amazon", "Google", "Microsoft"}, []string{"Strategy", "Factory", "Concurrency"}},
		{17, "lld-elevator-system", []string{"Amazon", "Microsoft", "Google"}, []string{"State Pattern", "SCAN", "Observer"}},
		{18, "lld-library-management", []string{"Amazon", "Microsoft"}, []string{"Repository", "Observer", "OOP"}},
		{19, "lld-chess-game", []string{"Google", "Meta", "Microsoft"}, []string{"Command Pattern", "Polymorphism"}},
		{20, "lld-food-delivery", []string{"Uber", "DoorDash", "Amazon"}, []string{"Decorator", "State Machine"}},
		{21, "lld-atm", []string{"Stripe", "Amazon", "Microsoft"}, []string{"State", "Chain of Responsibility"}},
		{22, "lld-hotel-booking", []string{"Airbnb", "Amazon", "Google"}, []string{"Interval Overlap", "Concurrency"}},
		{23, "lld-movie-ticket-booking", []string{"Amazon", "Google", "Meta"}, []string{"Seat Lock", "TTL", "Facade"}},
		{24, "lld-splitwise", []string{"Google", "Stripe", "Uber"}, []string{"Greedy Graph", "Strategy"}},
		{25, "lld-notification-framework", []string{"Uber", "Stripe", "Meta"}, []string{"Open/Closed", "Adapter"}},
		{26, "lld-logging-framework", []string{"Datadog", "Google", "Microsoft"}, []string{"Chain of Responsibility", "Singleton"}},
		{27, "lld-rate-limiter", []string{"Cloudflare", "Stripe", "Amazon"}, []string{"Token Bucket", "Sliding Window"}},
	}

	// Remaining 73 problems to reach Top 100 System Design Questions
	extra := []top100Spec{
		{28, "design-spotify-streaming", "Design Spotify Music Streaming", db.ProblemKindHld, db.DifficultyMedium, "Scalability", []string{"Spotify", "Apple", "Google"}, []string{"Audio CDN", "Playlists", "Caching"}, "Design low-latency audio streaming, offline downloads, and personalized Mixes for 500M listeners."},
		{29, "design-airbnb-booking", "Design Airbnb Property Booking", db.ProblemKindHld, db.DifficultyHard, "Database Design", []string{"Airbnb", "Amazon", "Meta"}, []string{"Geo Search", "Double-Booking Lock", "Pricing"}, "Architect date-range availability search, concurrency-safe reservations, and host payouts."},
		{30, "design-linkedin-connections", "Design LinkedIn Social Graph & Feed", db.ProblemKindHld, db.DifficultyHard, "Distributed Systems", []string{"LinkedIn", "Meta", "Microsoft"}, []string{"Graph BFS", "2nd-Degree", "Feed"}, "Design 1st/2nd/3rd degree connection traversal and professional feed ranking at 1B user scale."},
		{31, "design-discord-voice-chat", "Design Discord Real-Time Guild Chat", db.ProblemKindHld, db.DifficultyHard, "Real-Time Systems", []string{"Discord", "Meta", "Microsoft"}, []string{"WebSockets", "Elixir/Rust", "ScyllaDB"}, "Design millions of concurrent server channels, role permissions, and low-latency voice signaling."},
		{32, "design-slack-workspace", "Design Slack Enterprise Messaging", db.ProblemKindHld, db.DifficultyMedium, "Real-Time Systems", []string{"Slack", "Microsoft", "Google"}, []string{"Channels", "Search", "Presence"}, "Architect multi-tenant workspaces, threaded channels, enterprise search, and unread counters."},
		{33, "design-zoom-video-conferencing", "Design Zoom Video Conferencing", db.ProblemKindHld, db.DifficultyExpert, "Real-Time Systems", []string{"Zoom", "Google", "Meta", "Apple"}, []string{"WebRTC", "SFU", "Adaptive Bitrate"}, "Design SFU media routing, screen sharing, and dynamic quality adaptation for 1,000-person calls."},
		{34, "design-tiktok-for-you", "Design TikTok Short-Video Feed", db.ProblemKindHld, db.DifficultyHard, "Cloud Architecture", []string{"Meta", "Google", "Netflix"}, []string{"Prefetching", "ML Ranking", "CDN"}, "Architect zero-lag vertical video prefetching, creator uploads, and real-time recommendation feedback."},
		{35, "design-reddit-nested-comments", "Design Reddit Voting & Nested Threads", db.ProblemKindHld, db.DifficultyMedium, "Database Design", []string{"Meta", "Amazon", "Twitter / X"}, []string{"Tree Queries", "Sharded Counters", "Hot Sort"}, "Design deeply nested comment trees and high-contention upvote counters with hot-ranking scores."},
		{36, "design-typeahead-autocomplete", "Design Search Autocomplete (Typeahead)", db.ProblemKindHld, db.DifficultyMedium, "Caching", []string{"Google", "Amazon", "Microsoft"}, []string{"Trie", "Redis", "Top-K"}, "Build <20ms prefix autocomplete serving Top-K trending queries with offline trie rebuilding."},
		{37, "design-web-crawler", "Design a Polite Distributed Web Crawler", db.ProblemKindHld, db.DifficultyMedium, "Distributed Systems", []string{"Google", "Microsoft", "OpenAI"}, []string{"URL Frontier", "Bloom Filter", "DNS Cache"}, "Design a distributed crawler respecting robots.txt, crawl politeness, and duplicate URL detection."},
		{38, "design-metrics-monitoring", "Design Datadog Metrics & Alerting", db.ProblemKindHld, db.DifficultyExpert, "Event-Driven Architecture", []string{"Datadog", "Google", "Uber", "Netflix"}, []string{"TSDB", "Rollups", "Alerting"}, "Ingest 50M time-series datapoints/sec with Gorilla compression, downsampling, and threshold alerts."},
		{39, "design-distributed-logging", "Design Centralized Log Aggregation (ELK)", db.ProblemKindHld, db.DifficultyHard, "Messaging", []string{"Datadog", "Amazon", "Uber", "Cloudflare"}, []string{"Kafka", "Inverted Index", "Hot-Warm-Cold"}, "Collect, index, and query petabytes of structured application logs with trace correlation."},
		{40, "design-distributed-cache", "Design a Distributed Key-Value Cache", db.ProblemKindHld, db.DifficultyHard, "Caching", []string{"Meta", "Amazon", "Google", "Cloudflare"}, []string{"Consistent Hashing", "LRU", "Replication"}, "Design a Memcached/Redis-like distributed in-memory cache with virtual nodes and hot-key protection."},
		{41, "design-distributed-kv-store", "Design Dynamo-Style Distributed KV Store", db.ProblemKindHld, db.DifficultyExpert, "Distributed Systems", []string{"Amazon", "Apple", "Microsoft"}, []string{"Consistent Hashing", "Vector Clocks", "Quorum"}, "Architect a tunable-consistency key-value store with sloppy quorums, hinted handoff, and Merkle trees."},
		{42, "design-unique-id-generator", "Design Distributed 64-Bit ID Generator", db.ProblemKindHld, db.DifficultyEasy, "Fundamentals", []string{"Twitter / X", "Discord", "Instagram", "Uber"}, []string{"Snowflake", "Clock Skew", "Bit Packing"}, "Design a lock-free k-sortable 64-bit ID generator handling NTP clock drift and 100K IDs/sec/node."},
		{43, "design-pastebin", "Design Pastebin Text Snippet Service", db.ProblemKindHld, db.DifficultyEasy, "Fundamentals", []string{"Google", "Amazon", "Cloudflare"}, []string{"Object Storage", "TTL Cleanup", "Cache"}, "Design anonymous/authenticated text snippet sharing with syntax highlighting and TTL expiration."},
		{44, "design-top-k-heavy-hitters", "Design Real-Time Top-K Trending System", db.ProblemKindHld, db.DifficultyHard, "Event-Driven Architecture", []string{"Twitter / X", "Google", "YouTube", "Netflix"}, []string{"Count-Min Sketch", "Kafka Streams", "Sliding Window"}, "Compute approximate and exact Top-K most viewed videos/hashtags across 5m/1h/24h windows."},
		{45, "design-stock-exchange", "Design Electronic Stock Exchange Matching", db.ProblemKindHld, db.DifficultyExpert, "High Availability", []string{"Robinhood", "Stripe", "Google"}, []string{"Order Book", "Single-Writer", "Ultra-Low Latency"}, "Design deterministic price-time order matching, market data broadcast, and regulatory audit logs."},
		{46, "design-robinhood-brokerage", "Design Robinhood Trading & Portfolio API", db.ProblemKindHld, db.DifficultyHard, "Security", []string{"Robinhood", "Stripe", "Amazon"}, []string{"Double-Entry", "WebSockets", "ACID"}, "Architect live stock quotes, fractional share execution, buying-power checks, and settlement."},
		{47, "design-yelp-proximity", "Design Yelp / Google Maps Nearby Places", db.ProblemKindHld, db.DifficultyMedium, "Database Design", []string{"Google", "Uber", "Airbnb", "Apple"}, []string{"QuadTree", "Geohash", "Read Replicas"}, "Design spatial indexing for millions of POIs with dynamic radius filtering and review caching."},
		{48, "design-google-maps-routing", "Design Google Maps ETA & Navigation", db.ProblemKindHld, db.DifficultyExpert, "Distributed Systems", []string{"Google", "Uber", "Apple"}, []string{"Contraction Hierarchies", "Traffic Telemetry", "Tiles"}, "Architect partitioned road-graph shortest-path routing fused with real-time GPS traffic updates."},
		{49, "design-ticketmaster", "Design Ticketmaster High-Demand Events", db.ProblemKindHld, db.DifficultyHard, "High Availability", []string{"Amazon", "Stripe", "Cloudflare"}, []string{"Virtual Queue", "Seat Hold TTL", "Rate Limit"}, "Handle 500K concurrent fans rushing Taylor Swift ticket drops without overselling seats."},
		{50, "design-dropbox-sync", "Design Dropbox File Sync & Sharing", db.ProblemKindHld, db.DifficultyHard, "Database Design", []string{"Dropbox", "Google", "Microsoft", "Apple"}, []string{"Block Deduplication", "Delta Sync", "Long Polling"}, "Sync 4MB encrypted file chunks across desktop/mobile with conflict detection and LAN sync."},
		{51, "design-tinder-matching", "Design Tinder Geospatial Swipe Matching", db.ProblemKindHld, db.DifficultyMedium, "Scalability", []string{"Meta", "Uber", "Amazon"}, []string{"Geo Sharding", "Match Queue", "Redis"}, "Design low-latency profile deck generation, atomic mutual-like detection, and chat handoff."},
		{52, "design-doordash-eta", "Design DoorDash Order & Courier Dispatch", db.ProblemKindHld, db.DifficultyHard, "Real-Time Systems", []string{"DoorDash", "Uber", "Amazon"}, []string{"ETA ML", "Dispatch", "Kafka"}, "Optimize multi-order batching, kitchen prep ETA prediction, and live courier map tracking."},
		{53, "design-shopify-multi-tenant", "Design Shopify Multi-Tenant Storefronts", db.ProblemKindHld, db.DifficultyHard, "Cloud Architecture", []string{"Shopify", "Amazon", "Stripe"}, []string{"Tenant Isolation", "Edge Routing", "Sharding"}, "Architect custom-domain edge routing, noisy-neighbor protection, and flash-sale checkout."},
		{54, "design-api-gateway", "Design a Multi-Region API Gateway", db.ProblemKindHld, db.DifficultyHard, "API Design", []string{"Cloudflare", "Amazon", "Google", "Stripe"}, []string{"Envoy", "JWT", "Circuit Breaker"}, "Build an L7 gateway supporting dynamic routing, mTLS, JWT auth, rate limits, and canary weights."},
		{55, "design-cdn-edge", "Design a Global Content Delivery Network", db.ProblemKindHld, db.DifficultyExpert, "Cloud Architecture", []string{"Cloudflare", "Netflix", "Amazon", "Google"}, []string{"Anycast BGP", "Origin Shield", "Cache Invalidation"}, "Design Anycast routing, tiered edge/shield caches, and <5s global cache purge propagation."},
		{56, "design-feature-flag-service", "Design LaunchDarkly Feature Flag Platform", db.ProblemKindHld, db.DifficultyMedium, "API Design", []string{"Datadog", "Stripe", "Meta", "Microsoft"}, []string{"SSE Streaming", "Local SDK Eval", "CDN"}, "Deliver sub-second rule updates to millions of SDK clients with zero runtime evaluation network hops."},
		{57, "design-ab-testing-platform", "Design Enterprise A/B Experimentation Engine", db.ProblemKindHld, db.DifficultyHard, "Event-Driven Architecture", []string{"Meta", "Netflix", "Airbnb", "Spotify"}, []string{"Consistent Hashing", "Kafka", "ClickHouse"}, "Design deterministic user bucketing, mutual-exclusion layers, and real-time conversion metrics."},
		{58, "design-webhook-delivery", "Design Stripe-Style Reliable Webhook Delivery", db.ProblemKindHld, db.DifficultyMedium, "Messaging", []string{"Stripe", "Shopify", "GitHub"}, []string{"HMAC Signing", "Exponential Backoff", "Circuit Breaker"}, "Guarantee ordered, signed webhook delivery across slow/failing customer endpoints without head-of-line blocking."},
		{59, "design-fraud-detection", "Design Real-Time Payment Fraud Pipeline", db.ProblemKindHld, db.DifficultyHard, "Security", []string{"Stripe", "Amazon", "Robinhood", "Uber"}, []string{"Kafka", "Feature Store", "Rules Engine"}, "Score transactions in <50ms using streaming velocity features in Redis + ML inference."},
		{60, "design-sso-oauth-idp", "Design OAuth2 / OIDC Identity Provider", db.ProblemKindHld, db.DifficultyHard, "Security", []string{"Google", "Microsoft", "Amazon", "Apple"}, []string{"JWT", "PKCE", "Key Rotation"}, "Architect multi-tenant OIDC login, JWKS rotation, refresh token families, and revocation."},
		{61, "design-secrets-manager", "Design HashiCorp Vault / Secrets Manager", db.ProblemKindHld, db.DifficultyHard, "Security", []string{"Amazon", "Google", "Cloudflare"}, []string{"Envelope Encryption", "KMS", "Audit Log"}, "Design envelope encryption, dynamic DB lease credentials, and immutable access auditing."},
		{62, "design-distributed-lock", "Design Distributed Lock Service (Chubby/ZooKeeper)", db.ProblemKindHld, db.DifficultyExpert, "Distributed Systems", []string{"Google", "Amazon", "Uber", "Microsoft"}, []string{"Raft", "Fencing Tokens", "Leases"}, "Ensure mutual exclusion under network partitions using consensus leases and monotonic fencing tokens."},
		{63, "design-service-discovery", "Design Service Registry & Health Mesh", db.ProblemKindHld, db.DifficultyMedium, "Microservices", []string{"Netflix", "Google", "Amazon", "Uber"}, []string{"CoreDNS", "Gossip", "Heartbeats"}, "Design highly available service registration, client-side caching, and split-brain health checks."},
		{64, "design-cicd-runner", "Design GitHub Actions CI/CD Pipeline", db.ProblemKindHld, db.DifficultyHard, "Cloud Architecture", []string{"Microsoft", "GitHub", "Google", "Amazon"}, []string{"Ephemeral VMs", "Log Streaming", "Artifact Cache"}, "Schedule isolated container/VM build runners, stream live logs via WebSockets, and cache layers."},
		{65, "design-container-registry", "Design Docker Hub Container Registry", db.ProblemKindHld, db.DifficultyMedium, "Cloud Architecture", []string{"Amazon", "Google", "Microsoft", "Cloudflare"}, []string{"Content-Addressable", "S3", "CDN"}, "Store deduplicated OCI image layers in content-addressable Object Storage with signed manifests."},
		{66, "design-serverless-faas", "Design AWS Lambda Serverless Runtime", db.ProblemKindHld, db.DifficultyExpert, "Cloud Architecture", []string{"Amazon", "Cloudflare", "Google"}, []string{"Firecracker MicroVM", "Warm Pool", "Cold Start"}, "Minimize cold starts via snapshot warming pools, multi-tenant sandboxing, and burst concurrency routing."},
		{67, "design-llm-inference-gateway", "Design Scalable LLM Inference & Streaming API", db.ProblemKindHld, db.DifficultyExpert, "AI Infrastructure", []string{"OpenAI", "Google", "Microsoft", "Amazon"}, []string{"SSE Streaming", "Token Rate Limit", "GPU Queue"}, "Route prompts across GPU worker pools with continuous batching, token quotas, and semantic caching."},
		{68, "design-vector-rag-search", "Design Distributed Vector Search & RAG Engine", db.ProblemKindHld, db.DifficultyHard, "AI Infrastructure", []string{"OpenAI", "Google", "Meta", "Microsoft"}, []string{"HNSW", "Hybrid Search", "Chunking"}, "Index billions of embeddings across sharded HNSW nodes with metadata pre-filtering and freshness sync."},
		{69, "design-realtime-collab-docs", "Design Google Docs Real-Time Collaboration", db.ProblemKindHld, db.DifficultyExpert, "Real-Time Systems", []string{"Google", "Microsoft", "Notion"}, []string{"CRDT / OT", "WebSockets", "Snapshots"}, "Merge concurrent character edits deterministically using OT or CRDTs with cursor presence."},
		{70, "design-figma-multiplayer", "Design Figma Multiplayer Canvas Sync", db.ProblemKindHld, db.DifficultyExpert, "Real-Time Systems", []string{"Figma", "Google", "Meta"}, []string{"CRDT", "WebSockets", "Delta Checkpoints"}, "Synchronize vector object property mutations at 60fps across multiplayer editors."},
		{71, "design-notion-blocks", "Design Notion Block-Based Workspace", db.ProblemKindHld, db.DifficultyHard, "Database Design", []string{"Notion", "Microsoft", "Google"}, []string{"Block Tree", "Permissions", "Offline Sync"}, "Model recursive block hierarchies, fine-grained page ACLs, and optimistic offline edits."},
		{72, "design-jira-issue-tracker", "Design Linear / Jira Project Tracker", db.ProblemKindHld, db.DifficultyMedium, "Database Design", []string{"Microsoft", "Linear", "Amazon"}, []string{"Sync Engine", "RBAC", "Full-Text Search"}, "Design fast local-first issue syncing, custom workflow state transitions, and webhook triggers."},
		{73, "design-stripe-billing-metering", "Design Usage-Based Billing & Metering", db.ProblemKindHld, db.DifficultyHard, "Event-Driven Architecture", []string{"Stripe", "Datadog", "Amazon", "OpenAI"}, []string{"Idempotent Events", "Aggregation", "Invoicing"}, "Aggregate billions of API/token usage events without double-counting for monthly invoicing."},
		{74, "design-leaderboard-gaming", "Design Real-Time Global Gaming Leaderboard", db.ProblemKindHld, db.DifficultyEasy, "Caching", []string{"Discord", "Meta", "Apple", "Microsoft"}, []string{"Redis ZSET", "Sharded Ranks", "Pagination"}, "Maintain instant top-100 and relative player ranks for 50M active gamers using partitioned Redis ZSETs."},
		{75, "design-ad-click-aggregation", "Design Real-Time Ad Click Attribution", db.ProblemKindHld, db.DifficultyHard, "Event-Driven Architecture", []string{"Meta", "Google", "Amazon", "TikTok"}, []string{"Kafka", "Flink", "Exactly-Once"}, "Deduplicate click fraud and compute per-minute ad spend metrics with tumbling windows."},
		{76, "design-news-aggregator", "Design Google News / Personalized Reader", db.ProblemKindHld, db.DifficultyMedium, "Scalability", []string{"Google", "Apple", "Meta"}, []string{"RSS Ingestion", "Deduplication", "Personalization"}, "Crawl global publishers, cluster duplicate stories, and serve personalized regional feeds."},
		{77, "design-live-sports-scores", "Design Live Sports Score & Commentary Fan-Out", db.ProblemKindHld, db.DifficultyMedium, "Real-Time Systems", []string{"Twitter / X", "Apple", "Amazon"}, []string{"SSE", "Edge Cache", "Pub/Sub"}, "Broadcast play-by-play updates to 20M concurrent spectators via edge SSE fan-out."},
		{78, "design-auction-bidding", "Design eBay Real-Time Auction Platform", db.ProblemKindHld, db.DifficultyHard, "High Availability", []string{"Amazon", "Stripe", "Google"}, []string{"Optimistic Lock", "Countdown", "Event Log"}, "Process last-second sniping bids atomically with consistent closing timestamps and notifications."},
		{79, "design-code-judge", "Design LeetCode Online Code Execution Judge", db.ProblemKindHld, db.DifficultyMedium, "Cloud Architecture", []string{"Google", "Meta", "Amazon", "Microsoft"}, []string{"Sandboxed Containers", "Worker Queue", "Test Runner"}, "Execute untrusted code safely inside seccomp/gVisor sandboxes with CPU/memory limits and async grading."},
		{80, "design-multi-region-db-failover", "Design Zero-Data-Loss Multi-Region Failover", db.ProblemKindHld, db.DifficultyExpert, "High Availability", []string{"Google", "Amazon", "Netflix", "Stripe"}, []string{"RPO / RTO", "GeoDNS", "Consensus"}, "Design automated cross-region traffic evacuation while guarding against split-brain writes."},
		{81, "design-cdn-image-resizer", "Design On-the-Fly Image Transformation Proxy", db.ProblemKindHld, db.DifficultyMedium, "Caching", []string{"Cloudflare", "Meta", "Shopify"}, []string{"Edge Workers", "WebP/AVIF", "Origin Cache"}, "Resize, crop, and transcode images at the edge on first request with signed URL security."},
		{82, "design-canary-deployment", "Design Automated Canary Rollout Controller", db.ProblemKindHld, db.DifficultyMedium, "Microservices", []string{"Netflix", "Google", "Uber", "Amazon"}, []string{"Traffic Splitting", "SLO Rollback", "Prometheus"}, "Progressively shift 1% -> 10% -> 50% -> 100% traffic while auto-rolling back on p99/5xx anomalies."},
		{83, "design-cdc-pipeline", "Design Change Data Capture (Debezium) Pipeline", db.ProblemKindHld, db.DifficultyHard, "Event-Driven Architecture", []string{"Uber", "Airbnb", "Shopify", "Stripe"}, []string{"WAL Streaming", "Kafka", "Outbox"}, "Stream PostgreSQL WAL commits reliably into Kafka to keep search indexes and data lakes in sync."},
		{84, "design-email-service", "Design Gmail / Enterprise Email Platform", db.ProblemKindHld, db.DifficultyHard, "Database Design", []string{"Google", "Microsoft", "Apple"}, []string{"SMTP", "Attachment Dedup", "IMAP Search"}, "Handle SMTP ingestion, spam filtering, threaded inbox indexing, and deduplicated attachment storage."},
		{85, "design-calendly-scheduler", "Design Calendly Global Appointment Scheduler", db.ProblemKindHld, db.DifficultyMedium, "API Design", []string{"Google", "Microsoft", "Zoom"}, []string{"Timezone Rules", "Calendar Sync", "Booking Lock"}, "Compute free/busy intersections across timezones and prevent double-booked calendar slots."},
		{86, "design-weather-telemetry", "Design Global IoT Weather Sensor Ingestion", db.ProblemKindHld, db.DifficultyMedium, "Messaging", []string{"Amazon", "Google", "Apple"}, []string{"MQTT", "Kafka", "TimescaleDB"}, "Ingest millions of intermittent IoT sensor readings and serve regional forecast tiles."},
		{87, "design-pastebin-analytics", "Design Short Link & QR Analytics Platform", db.ProblemKindHld, db.DifficultyEasy, "Fundamentals", []string{"Amazon", "Shopify", "Cloudflare"}, []string{"Redis", "ClickHouse", "QR Generation"}, "Generate custom QR codes and aggregate geo/device click breakdowns asynchronously."},
		{88, "design-podcast-platform", "Design Podcast Distribution & RSS Feed Engine", db.ProblemKindHld, db.DifficultyEasy, "Fundamentals", []string{"Spotify", "Apple", "Amazon"}, []string{"RSS", "CDN", "Async Audio"}, "Ingest creator episodes, normalize loudness, generate RSS XML, and serve via global CDN."},
		{89, "design-url-safety-scanner", "Design Real-Time Phishing & Malware URL Scanner", db.ProblemKindHld, db.DifficultyMedium, "Security", []string{"Google", "Cloudflare", "Microsoft"}, []string{"Bloom Filter", "Edge Cache", "Async Sandbox"}, "Block malicious links in <5ms using edge Bloom Filters backed by async sandbox inspection."},
		{90, "design-billing-invoice-pdf", "Design High-Volume Async PDF Invoice Generator", db.ProblemKindHld, db.DifficultyEasy, "Messaging", []string{"Stripe", "Shopify", "Amazon"}, []string{"SQS", "Worker Pool", "S3 Presigned"}, "Generate millions of monthly PDF invoices via queued workers and serve via presigned URLs."},
		{91, "lld-vending-machine", "Vending Machine (LLD)", db.ProblemKindLld, db.DifficultyEasy, "State & Concurrency", []string{"Amazon", "Microsoft"}, []string{"State Pattern", "Inventory"}, "Model coin insertion, product selection, change calculation, and dispense states cleanly."},
		{92, "lld-snake-and-ladder", "Snake and Ladder Game (LLD)", db.ProblemKindLld, db.DifficultyEasy, "Object-Oriented Design", []string{"Amazon", "Google"}, []string{"Board", "Factory", "Turn Loop"}, "Model configurable boards, jump entities (snakes/ladders), dice strategies, and multiplayer turns."},
		{93, "lld-tic-tac-toe", "Extensible NxN Tic-Tac-Toe (LLD)", db.ProblemKindLld, db.DifficultyEasy, "Object-Oriented Design", []string{"Google", "Microsoft", "Meta"}, []string{"O(1) Win Check", "Strategy"}, "Design NxN board, bot/human player strategies, and O(1) row/col/diagonal win detection."},
		{94, "lld-lru-lfu-cache", "Thread-Safe LRU / LFU Cache Library (LLD)", db.ProblemKindLld, db.DifficultyMedium, "Design Patterns", []string{"Google", "Meta", "Amazon", "Apple"}, []string{"Doubly Linked List", "HashMap", "RWLock"}, "Implement O(1) eviction policies behind a generic Cache interface with TTL and thread safety."},
		{95, "lld-in-memory-sql", "In-Memory Relational Table Engine (LLD)", db.ProblemKindLld, db.DifficultyHard, "Database Design", []string{"Google", "Datadog", "Microsoft"}, []string{"Schema", "Indexing", "Query Filter"}, "Design tables, typed columns, secondary hash indexes, and composable WHERE predicates."},
		{96, "lld-pub-sub-broker", "In-Process Pub/Sub Event Broker (LLD)", db.ProblemKindLld, db.DifficultyMedium, "State & Concurrency", []string{"Uber", "LinkedIn", "Amazon"}, []string{"Observer", "Worker Goroutines", "Offset"}, "Model topics, concurrent subscriber offsets, non-blocking fan-out, and retry queues."},
		{97, "lld-task-scheduler", "Thread-Pool Delayed Task Scheduler (LLD)", db.ProblemKindLld, db.DifficultyMedium, "State & Concurrency", []string{"Google", "Uber", "Meta"}, []string{"PriorityQueue", "Cron", "Worker Pool"}, "Implement one-shot and recurring tasks backed by a thread-safe min-heap delay queue."},
		{98, "lld-car-rental", "Car Rental & Fleet Reservation (LLD)", db.ProblemKindLld, db.DifficultyMedium, "Object-Oriented Design", []string{"Uber", "Amazon", "Airbnb"}, []string{"Repository", "Pricing Strategy"}, "Model branches, vehicle categories, reservation intervals, damage logs, and billing."},
		{99, "lld-unix-file-search", "Extensible Unix File Search Filter (LLD)", db.ProblemKindLld, db.DifficultyEasy, "Design Patterns", []string{"Amazon", "Google", "Apple"}, []string{"Specification Pattern", "Composite"}, "Combine size, extension, name, and age predicates using AND/OR Specification combinators."},
		{100, "lld-stock-broker-oms", "Order Management & Matching Engine (LLD)", db.ProblemKindLld, db.DifficultyHard, "Design Patterns", []string{"Robinhood", "Stripe", "Google"}, []string{"Command", "Observer", "OrderBook"}, "Model Limit/Market orders, bid/ask priority heaps, trade execution events, and portfolio updates."},
	}

	// Update ranks/companies/tags on existing 1..27 problems
	for _, bm := range baseMeta {
		cJSON, _ := json.Marshal(bm.Companies)
		tJSON, _ := json.Marshal(bm.Tags)
		_, _ = client.Problem.FindUnique(db.Problem.Slug.Equals(bm.Slug)).Update(
			db.Problem.Companies.Set(db.JSON(cJSON)),
			db.Problem.Tags.Set(db.JSON(tJSON)),
			db.Problem.IsTop100.Set(true),
			db.Problem.FrequencyRank.Set(bm.Rank),
		).Exec(ctx)
	}

	// Batch check existing slugs
	existingRows, _ := client.Problem.FindMany().Exec(ctx)
	existingMap := make(map[string]bool, len(existingRows))
	for _, er := range existingRows {
		existingMap[er.Slug] = true
	}

	var toInsert []top100Spec
	for _, sp := range extra {
		if !existingMap[sp.Slug] {
			toInsert = append(toInsert, sp)
		}
	}
	if len(toInsert) == 0 {
		return
	}

	// Concurrent worker pool to seed remaining Top-100 problems quickly
	sem := make(chan struct{}, 8)
	var wg sync.WaitGroup

	for _, sp := range toInsert {
		wg.Add(1)
		go func(item top100Spec) {
			defer wg.Done()
			sem <- struct{}{}
			defer func() { <-sem }()

			cJSON, _ := json.Marshal(item.Companies)
			tJSON, _ := json.Marshal(item.Tags)
			concp, _ := json.Marshal(item.Tags)
			fn, _ := json.Marshal([]string{
				fmt.Sprintf("Core APIs & domain workflows for %s", item.Title),
				"High-throughput read/write separation and fault isolation",
				"Real-time monitoring, observability, and graceful degradation",
			})
			nfn, _ := json.Marshal([]string{
				"99.99% availability SLA across multiple availability zones",
				"Low p99 latency under 10x peak traffic bursts",
			})
			trf, _ := json.Marshal(map[string]interface{}{
				"scaleTier": "High Scale",
				"companies": item.Companies,
			})
			starter, _ := json.Marshal(map[string]interface{}{
				"nodes": []studio.CanvasNode{
					{ID: "c1", Type: "systemNode", Position: map[string]float64{"x": 80, "y": 160}, Data: map[string]interface{}{"componentType": "client", "label": "Client"}},
				},
				"edges": []studio.CanvasEdge{},
			})
			if item.Kind == db.ProblemKindLld {
				starter, _ = json.Marshal(map[string]interface{}{
					"nodes": []studio.CanvasNode{
						{ID: "u1", Type: "umlNode", Position: map[string]float64{"x": 140, "y": 140}, Data: map[string]interface{}{"componentType": "uml-interface", "label": "CoreInterface", "config": map[string]interface{}{"stereotype": "interface", "methods": []string{"+ execute(): Result"}}}},
					},
					"edges": []studio.CanvasEdge{},
				})
			}
			example, _ := json.Marshal(map[string]interface{}{
				"nodes": []studio.CanvasNode{
					{ID: "ex-c", Type: "systemNode", Position: map[string]float64{"x": 60, "y": 160}, Data: map[string]interface{}{"componentType": "client", "label": "Client"}},
					{ID: "ex-gw", Type: "systemNode", Position: map[string]float64{"x": 270, "y": 160}, Data: map[string]interface{}{"componentType": "api-gateway", "label": "API Gateway"}},
					{ID: "ex-app", Type: "systemNode", Position: map[string]float64{"x": 490, "y": 160}, Data: map[string]interface{}{"componentType": "app-server", "label": "Domain Cluster", "config": map[string]interface{}{"replicas": 3}}},
					{ID: "ex-red", Type: "systemNode", Position: map[string]float64{"x": 720, "y": 70}, Data: map[string]interface{}{"componentType": "redis", "label": "Redis Cluster"}},
					{ID: "ex-db", Type: "systemNode", Position: map[string]float64{"x": 720, "y": 240}, Data: map[string]interface{}{"componentType": "postgresql", "label": "Primary DB", "config": map[string]interface{}{"replication": true}}},
				},
				"edges": []studio.CanvasEdge{
					{ID: "e1", Source: "ex-c", Target: "ex-gw", Label: "HTTPS"},
					{ID: "e2", Source: "ex-gw", Target: "ex-app", Label: "gRPC"},
					{ID: "e3", Source: "ex-app", Target: "ex-red", Label: "Cache"},
					{ID: "e4", Source: "ex-app", Target: "ex-db", Label: "SQL"},
				},
			})

			xp := 150
			if item.Difficulty == db.DifficultyEasy {
				xp = 120
			} else if item.Difficulty == db.DifficultyHard {
				xp = 220
			} else if item.Difficulty == db.DifficultyExpert {
				xp = 280
			}

			editorial := fmt.Sprintf("## Reference Architecture: %s\n\nCommonly asked at **%s**.\n\n1. **Edge & Gateway**: Terminate TLS, enforce rate limits, and route cleanly.\n2. **Compute & Caching**: Keep compute stateless behind Load Balancers and absorb hot reads in Redis.\n3. **Data & Async**: Partition storage around access patterns and offload heavy work to Kafka/queues.", item.Title, fmt.Sprint(item.Companies))

			created, err := client.Problem.CreateOne(
				db.Problem.Slug.Set(item.Slug),
				db.Problem.Title.Set(item.Title),
				db.Problem.Category.Set(item.Category),
				db.Problem.Summary.Set(item.Summary),
				db.Problem.Description.Set(item.Summary+" Design the end-to-end architecture, APIs, data model, scaling bottlenecks, and failure recovery."),
				db.Problem.Editorial.Set(editorial),
				db.Problem.Kind.Set(item.Kind),
				db.Problem.Difficulty.Set(item.Difficulty),
				db.Problem.XpReward.Set(xp),
				db.Problem.Companies.Set(db.JSON(cJSON)),
				db.Problem.Tags.Set(db.JSON(tJSON)),
				db.Problem.IsTop100.Set(true),
				db.Problem.FrequencyRank.Set(item.Rank),
				db.Problem.FunctionalRequirements.Set(db.JSON(fn)),
				db.Problem.NonFunctionalRequirements.Set(db.JSON(nfn)),
				db.Problem.ExpectedTraffic.Set(db.JSON(trf)),
				db.Problem.RelatedConcepts.Set(db.JSON(concp)),
				db.Problem.StarterTemplate.Set(db.JSON(starter)),
				db.Problem.ExampleArchitecture.Set(db.JSON(example)),
				db.Problem.TotalSubmissions.Set(80+item.Rank*3),
				db.Problem.AcceptedSubmissions.Set(52+item.Rank*2),
			).Exec(ctx)
			if err != nil {
				return
			}

			hints := []string{
				fmt.Sprintf("Clarify the core APIs, scale targets, and consistency SLAs for %s.", item.Title),
				fmt.Sprintf("Identify the primary read/write bottlenecks and evaluate %s.", fmt.Sprint(item.Tags)),
				"Add replication, caching, async decoupling, and observability to remove single points of failure.",
			}
			for lvl, hText := range hints {
				_, _ = client.ProblemHint.CreateOne(
					db.ProblemHint.Problem.Link(db.Problem.ID.Equals(created.ID)),
					db.ProblemHint.Level.Set(lvl+1),
					db.ProblemHint.Title.Set(hintTitle(lvl+1)),
					db.ProblemHint.Content.Set(hText),
					db.ProblemHint.PenaltyPct.Set(5),
				).Exec(ctx)
			}
		}(sp)
	}
	wg.Wait()
}
