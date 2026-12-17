package studio

// ComponentDefinition describes a reusable HLD or LLD component in the Studio Library.
type ComponentDefinition struct {
	ID              string                 `json:"id"`
	Name            string                 `json:"name"`
	Category        string                 `json:"category"`
	Kind            string                 `json:"kind"` // HLD or LLD
	Icon            string                 `json:"icon"`
	Color           string                 `json:"color"`
	Description     string                 `json:"description"`
	Responsibilities []string              `json:"responsibilities"`
	DefaultConfig   map[string]interface{} `json:"defaultConfig"`
	InspectorFields []InspectorField       `json:"inspectorFields"`
	Protocols       []string               `json:"protocols"`
	Documentation   string                 `json:"documentation"`
}

// InspectorField defines an editable property in the right-hand Component Inspector.
type InspectorField struct {
	Key         string   `json:"key"`
	Label       string   `json:"label"`
	Type        string   `json:"type"` // "select", "number", "boolean", "text"
	Options     []string `json:"options,omitempty"`
	Description string   `json:"description,omitempty"`
}

// GetComponentLibrary returns all 30+ HLD & LLD components with full metadata & inspector schemas.
func GetComponentLibrary() []ComponentDefinition {
	return []ComponentDefinition{
		// Infrastructure
		{
			ID: "client", Name: "Client", Category: "Infrastructure", Kind: "HLD", Icon: "MonitorSmartphone", Color: "#38bdf8",
			Description: "Web browser, mobile app, or external API consumer initiating requests.",
			Responsibilities: []string{"Render UI / consume APIs", "Local caching & retries", "TLS handshake"},
			DefaultConfig: map[string]interface{}{"platform": "Web + Mobile", "protocol": "HTTPS", "concurrentUsers": 50000},
			InspectorFields: []InspectorField{
				{Key: "platform", Label: "Platform", Type: "select", Options: []string{"Web Browser", "iOS / Android", "Web + Mobile", "IoT / Edge"}},
				{Key: "protocol", Label: "Protocol", Type: "select", Options: []string{"HTTPS", "WebSocket", "gRPC", "GraphQL"}},
				{Key: "concurrentUsers", Label: "Concurrent Users", Type: "number"},
			},
			Protocols: []string{"HTTPS", "WSS", "gRPC"},
			Documentation: "Entry point for user traffic. Use exponential backoff with jitter on client retries.",
		},
		{
			ID: "dns", Name: "DNS", Category: "Infrastructure", Kind: "HLD", Icon: "Globe", Color: "#60a5fa",
			Description: "Distributed domain name resolution with GeoDNS and health-check failover.",
			Responsibilities: []string{"Domain-to-IP resolution", "Geo-routing", "Weighted traffic splitting"},
			DefaultConfig: map[string]interface{}{"routingPolicy": "Latency-Based", "ttlSeconds": 60, "dnssec": true},
			InspectorFields: []InspectorField{
				{Key: "routingPolicy", Label: "Routing Policy", Type: "select", Options: []string{"Simple", "Weighted", "Latency-Based", "Geolocation", "Failover"}},
				{Key: "ttlSeconds", Label: "TTL (seconds)", Type: "number"},
				{Key: "dnssec", Label: "DNSSEC Enabled", Type: "boolean"},
			},
			Protocols: []string{"DNS/UDP", "DoH"},
			Documentation: "Lower TTL enables faster failover at the cost of increased DNS query load.",
		},
		{
			ID: "cdn", Name: "CDN", Category: "Infrastructure", Kind: "HLD", Icon: "Zap", Color: "#a78bfa",
			Description: "Edge content delivery network caching static assets, media chunks, and edge responses.",
			Responsibilities: []string{"Edge caching", "TLS termination", "DDoS absorption", "Origin shield"},
			DefaultConfig: map[string]interface{}{"regions": "Global (200+ PoPs)", "cacheTtl": 3600, "originShield": true},
			InspectorFields: []InspectorField{
				{Key: "regions", Label: "Edge Footprint", Type: "select", Options: []string{"US/EU", "Global (200+ PoPs)", "APAC Priority"}},
				{Key: "cacheTtl", Label: "Cache TTL (sec)", Type: "number"},
				{Key: "originShield", Label: "Origin Shield", Type: "boolean"},
			},
			Protocols: []string{"HTTP/3", "HTTPS"},
			Documentation: "Reduces origin bandwidth by 70-95% for static media and cacheable API responses.",
		},
		{
			ID: "load-balancer", Name: "Load Balancer", Category: "Infrastructure", Kind: "HLD", Icon: "GitFork", Color: "#34d399",
			Description: "L4/L7 traffic distributor with active health checks and TLS termination.",
			Responsibilities: []string{"Distribute traffic", "Health checks", "TLS termination", "Sticky sessions"},
			DefaultConfig: map[string]interface{}{"layer": "L7 (HTTP/gRPC)", "algorithm": "Least Connections", "healthCheckSec": 5, "replicas": 2},
			InspectorFields: []InspectorField{
				{Key: "layer", Label: "OSI Layer", Type: "select", Options: []string{"L4 (TCP)", "L7 (HTTP/gRPC)"}},
				{Key: "algorithm", Label: "Balancing Algorithm", Type: "select", Options: []string{"Round Robin", "Least Connections", "Consistent Hashing", "IP Hash"}},
				{Key: "healthCheckSec", Label: "Health Check Interval (s)", Type: "number"},
				{Key: "replicas", Label: "HA Pair Replicas", Type: "number"},
			},
			Protocols: []string{"HTTP/2", "TCP", "gRPC"},
			Documentation: "Always deploy in active-active or active-passive pairs to avoid an edge SPOF.",
		},
		{
			ID: "reverse-proxy", Name: "Reverse Proxy", Category: "Infrastructure", Kind: "HLD", Icon: "Shield", Color: "#2dd4bf",
			Description: "Nginx/Envoy reverse proxy handling compression, header routing, and connection pooling.",
			Responsibilities: []string{"Request buffering", "Gzip/Brotli compression", "SSL termination"},
			DefaultConfig: map[string]interface{}{"engine": "Envoy", "maxConnections": 10000, "compression": true},
			InspectorFields: []InspectorField{
				{Key: "engine", Label: "Proxy Engine", Type: "select", Options: []string{"Nginx", "Envoy", "HAProxy", "Caddy"}},
				{Key: "maxConnections", Label: "Max Connections", Type: "number"},
				{Key: "compression", Label: "Brotli/Gzip", Type: "boolean"},
			},
			Protocols: []string{"HTTP/2", "HTTP/3"},
			Documentation: "Protects upstream app workers from slow-client attacks via request buffering.",
		},
		{
			ID: "api-gateway", Name: "API Gateway", Category: "Infrastructure", Kind: "HLD", Icon: "Network", Color: "#818cf8",
			Description: "Centralized API ingress handling auth validation, rate limiting, and routing.",
			Responsibilities: []string{"JWT validation", "Rate limiting", "Request transformation", "Circuit breaking"},
			DefaultConfig: map[string]interface{}{"rateLimitRps": 5000, "authMode": "JWT + OAuth2", "circuitBreaker": true, "replicas": 3},
			InspectorFields: []InspectorField{
				{Key: "rateLimitRps", Label: "Rate Limit (req/s)", Type: "number"},
				{Key: "authMode", Label: "Auth Enforcement", Type: "select", Options: []string{"JWT + OAuth2", "API Key", "mTLS", "None"}},
				{Key: "circuitBreaker", Label: "Circuit Breaker", Type: "boolean"},
				{Key: "replicas", Label: "Gateway Nodes", Type: "number"},
			},
			Protocols: []string{"REST", "GraphQL", "gRPC"},
			Documentation: "Prevents abuse and isolates internal microservice topologies from external clients.",
		},
		{
			ID: "web-server", Name: "Web Server", Category: "Infrastructure", Kind: "HLD", Icon: "Server", Color: "#38bdf8",
			Description: "Stateless frontend/SSR web tier serving Next.js/HTML bundles and static assets.",
			Responsibilities: []string{"SSR rendering", "Static asset serving", "Edge routing"},
			DefaultConfig: map[string]interface{}{"replicas": 3, "cpuCores": 4, "autoscaling": true},
			InspectorFields: []InspectorField{
				{Key: "replicas", Label: "Replicas", Type: "number"},
				{Key: "cpuCores", Label: "vCPU per Instance", Type: "number"},
				{Key: "autoscaling", Label: "Auto-Scaling", Type: "boolean"},
			},
			Protocols: []string{"HTTP/2"},
			Documentation: "Keep web servers stateless so horizontal scaling can react instantly to traffic spikes.",
		},
		{
			ID: "app-server", Name: "Application Server", Category: "Infrastructure", Kind: "HLD", Icon: "Cpu", Color: "#6366f1",
			Description: "Core stateless backend compute tier executing domain logic and orchestrating data.",
			Responsibilities: []string{"Business logic", "Input validation", "Downstream orchestration"},
			DefaultConfig: map[string]interface{}{"runtime": "Go / Chi", "replicas": 3, "maxConcurrency": 2000, "autoscaling": true},
			InspectorFields: []InspectorField{
				{Key: "runtime", Label: "Runtime", Type: "select", Options: []string{"Go / Chi", "Node.js", "Java Spring", "Python FastAPI", "Rust Axum"}},
				{Key: "replicas", Label: "Replicas", Type: "number"},
				{Key: "maxConcurrency", Label: "Max Concurrency", Type: "number"},
				{Key: "autoscaling", Label: "HPA Auto-Scaling", Type: "boolean"},
			},
			Protocols: []string{"HTTP", "gRPC"},
			Documentation: "Scale horizontally behind a Load Balancer; keep connection pools bounded to protect databases.",
		},

		// Databases
		{
			ID: "postgresql", Name: "PostgreSQL", Category: "Databases", Kind: "HLD", Icon: "Database", Color: "#3b82f6",
			Description: "ACID relational database with MVCC, JSONB, indexing, and streaming read replicas.",
			Responsibilities: []string{"ACID transactions", "Relational integrity", "Complex queries"},
			DefaultConfig: map[string]interface{}{"replication": true, "readReplicas": 2, "poolSize": 100, "sharding": "None"},
			InspectorFields: []InspectorField{
				{Key: "replication", Label: "Primary-Replica HA", Type: "boolean"},
				{Key: "readReplicas", Label: "Read Replicas", Type: "number"},
				{Key: "poolSize", Label: "Max Connections / Pool", Type: "number"},
				{Key: "sharding", Label: "Partitioning Strategy", Type: "select", Options: []string{"None", "Range Partitioning", "Hash Sharding (Citus)", "Tenant Sharding"}},
			},
			Protocols: []string{"PostgreSQL Wire"},
			Documentation: "Use PgBouncer in transaction pooling mode to prevent connection exhaustion under high concurrency.",
		},
		{
			ID: "mysql", Name: "MySQL", Category: "Databases", Kind: "HLD", Icon: "Database", Color: "#0ea5e9",
			Description: "High-throughput relational store (InnoDB) ideal for OLTP workloads and Vitess sharding.",
			Responsibilities: []string{"OLTP transactions", "Indexed lookups", "Master-slave replication"},
			DefaultConfig: map[string]interface{}{"replication": true, "readReplicas": 2, "engine": "InnoDB"},
			InspectorFields: []InspectorField{
				{Key: "replication", Label: "Replication Enabled", Type: "boolean"},
				{Key: "readReplicas", Label: "Read Replicas", Type: "number"},
				{Key: "engine", Label: "Storage Engine", Type: "select", Options: []string{"InnoDB", "Vitess Sharded"}},
			},
			Protocols: []string{"MySQL Protocol"},
			Documentation: "Keep transactions short to minimize InnoDB row-lock contention.",
		},
		{
			ID: "mongodb", Name: "MongoDB", Category: "Databases", Kind: "HLD", Icon: "Layers", Color: "#22c55e",
			Description: "Document database with replica sets and horizontal shard keys for flexible schemas.",
			Responsibilities: []string{"Document storage", "Horizontal sharding", "Flexible indexing"},
			DefaultConfig: map[string]interface{}{"replication": true, "replicaSetSize": 3, "sharded": false},
			InspectorFields: []InspectorField{
				{Key: "replication", Label: "Replica Set HA", Type: "boolean"},
				{Key: "replicaSetSize", Label: "Replica Set Members", Type: "number"},
				{Key: "sharded", Label: "Sharded Cluster", Type: "boolean"},
			},
			Protocols: []string{"MongoDB Wire"},
			Documentation: "Choose high-cardinality shard keys to prevent hot shards on write-heavy collections.",
		},
		{
			ID: "cassandra", Name: "Cassandra", Category: "Databases", Kind: "HLD", Icon: "HardDrive", Color: "#06b6d4",
			Description: "Masterless wide-column NoSQL store built for massive write throughput and linear scale.",
			Responsibilities: []string{"High write throughput", "Tunable consistency", "Multi-region active-active"},
			DefaultConfig: map[string]interface{}{"replicationFactor": 3, "consistencyLevel": "QUORUM", "nodes": 6},
			InspectorFields: []InspectorField{
				{Key: "replicationFactor", Label: "Replication Factor", Type: "number"},
				{Key: "consistencyLevel", Label: "Consistency Level", Type: "select", Options: []string{"ONE", "QUORUM", "LOCAL_QUORUM", "ALL"}},
				{Key: "nodes", Label: "Ring Nodes", Type: "number"},
			},
			Protocols: []string{"CQL"},
			Documentation: "Model tables around query access patterns; avoid cross-partition joins.",
		},
		{
			ID: "dynamodb", Name: "DynamoDB", Category: "Databases", Kind: "HLD", Icon: "Table2", Color: "#f59e0b",
			Description: "Serverless key-value and document database with single-digit millisecond latency.",
			Responsibilities: []string{"Predictable low latency", "Auto-partitioning", "Global tables"},
			DefaultConfig: map[string]interface{}{"capacityMode": "On-Demand", "globalTables": true, "daxCache": false},
			InspectorFields: []InspectorField{
				{Key: "capacityMode", Label: "Capacity Mode", Type: "select", Options: []string{"On-Demand", "Provisioned + AutoScale"}},
				{Key: "globalTables", Label: "Global Tables", Type: "boolean"},
				{Key: "daxCache", Label: "DAX Read Cache", Type: "boolean"},
			},
			Protocols: []string{"HTTPS / AWS SDK"},
			Documentation: "Design composite partition + sort keys carefully to avoid hot-partition throttling.",
		},
		{
			ID: "redis", Name: "Redis", Category: "Databases", Kind: "HLD", Icon: "Flame", Color: "#ef4444",
			Description: "In-memory data structure store for caching, rate limiting, leaderboards, and locks.",
			Responsibilities: []string{"Sub-ms caching", "Distributed rate limiting", "Sorted sets / PubSub"},
			DefaultConfig: map[string]interface{}{"cacheStrategy": "Cache-Aside (Lazy)", "evictionPolicy": "allkeys-lru", "memoryGb": 16, "replication": true, "persistence": "AOF + RDB", "ttlSeconds": 300},
			InspectorFields: []InspectorField{
				{Key: "cacheStrategy", Label: "Cache Strategy", Type: "select", Options: []string{"Cache-Aside (Lazy)", "Write-Through", "Write-Behind", "Read-Through"}},
				{Key: "evictionPolicy", Label: "Eviction Policy", Type: "select", Options: []string{"allkeys-lru", "volatile-lru", "allkeys-lfu", "noeviction"}},
				{Key: "memoryGb", Label: "Memory (GB)", Type: "number"},
				{Key: "replication", Label: "Sentinel / Cluster HA", Type: "boolean"},
				{Key: "persistence", Label: "Persistence", Type: "select", Options: []string{"None (Pure Cache)", "RDB Snapshots", "AOF + RDB"}},
				{Key: "ttlSeconds", Label: "Default TTL (sec)", Type: "number"},
			},
			Protocols: []string{"RESP"},
			Documentation: "Guard against cache stampedes using single-flight locks or probabilistic early expiration.",
		},
		{
			ID: "elasticsearch", Name: "Elasticsearch", Category: "Databases", Kind: "HLD", Icon: "Search", Color: "#eab308",
			Description: "Distributed inverted-index search and analytics engine for full-text and log search.",
			Responsibilities: []string{"Full-text search", "Fuzzy matching", "Aggregations"},
			DefaultConfig: map[string]interface{}{"shards": 5, "replicas": 1, "refreshIntervalSec": 1},
			InspectorFields: []InspectorField{
				{Key: "shards", Label: "Primary Shards", Type: "number"},
				{Key: "replicas", Label: "Replica Shards", Type: "number"},
				{Key: "refreshIntervalSec", Label: "Index Refresh (s)", Type: "number"},
			},
			Protocols: []string{"HTTP / JSON"},
			Documentation: "Sync asynchronously from primary DB via CDC (Debezium/Kafka) rather than dual-writes.",
		},

		// Messaging
		{
			ID: "kafka", Name: "Kafka", Category: "Messaging", Kind: "HLD", Icon: "Activity", Color: "#f97316",
			Description: "Distributed commit-log event streaming platform for high-throughput pub/sub & CDC.",
			Responsibilities: []string{"Durable event log", "Partitioned ordering", "Consumer group scaling"},
			DefaultConfig: map[string]interface{}{"partitions": 12, "replicationFactor": 3, "retentionHours": 168},
			InspectorFields: []InspectorField{
				{Key: "partitions", Label: "Topic Partitions", Type: "number"},
				{Key: "replicationFactor", Label: "Replication Factor", Type: "number"},
				{Key: "retentionHours", Label: "Retention (Hours)", Type: "number"},
			},
			Protocols: []string{"Kafka Binary"},
			Documentation: "Max consumer concurrency equals partition count. Use Dead Letter Topics for poison pills.",
		},
		{
			ID: "rabbitmq", Name: "RabbitMQ", Category: "Messaging", Kind: "HLD", Icon: "Mail", Color: "#fb923c",
			Description: "Smart AMQP message broker with exchanges, routing keys, and dead-letter queues.",
			Responsibilities: []string{"Task queues", "Complex routing", "Priority & delayed jobs"},
			DefaultConfig: map[string]interface{}{"quorumQueues": true, "prefetchCount": 50, "dlqEnabled": true},
			InspectorFields: []InspectorField{
				{Key: "quorumQueues", Label: "Quorum Queues HA", Type: "boolean"},
				{Key: "prefetchCount", Label: "Consumer Prefetch", Type: "number"},
				{Key: "dlqEnabled", Label: "Dead Letter Queue", Type: "boolean"},
			},
			Protocols: []string{"AMQP 0-9-1"},
			Documentation: "Set bounded prefetch counts and enable publisher confirms for critical jobs.",
		},
		{
			ID: "sqs", Name: "SQS", Category: "Messaging", Kind: "HLD", Icon: "Inbox", Color: "#f43f5e",
			Description: "Managed distributed message queue decoupling microservices with DLQ support.",
			Responsibilities: []string{"Work decoupling", "At-least-once delivery", "Visibility timeouts"},
			DefaultConfig: map[string]interface{}{"queueType": "Standard", "visibilityTimeoutSec": 30, "dlqEnabled": true},
			InspectorFields: []InspectorField{
				{Key: "queueType", Label: "Queue Type", Type: "select", Options: []string{"Standard", "FIFO"}},
				{Key: "visibilityTimeoutSec", Label: "Visibility Timeout (s)", Type: "number"},
				{Key: "dlqEnabled", Label: "Dead-Letter Queue", Type: "boolean"},
			},
			Protocols: []string{"HTTPS"},
			Documentation: "Consumers must be idempotent because Standard queues guarantee at-least-once delivery.",
		},
		{
			ID: "pubsub", Name: "Pub/Sub", Category: "Messaging", Kind: "HLD", Icon: "Radio", Color: "#ec4899",
			Description: "Global serverless publish-subscribe messaging for fan-out event distribution.",
			Responsibilities: []string{"Fan-out delivery", "Push/Pull subscriptions", "Global ingestion"},
			DefaultConfig: map[string]interface{}{"deliveryType": "Pull", "exactlyOnce": false},
			InspectorFields: []InspectorField{
				{Key: "deliveryType", Label: "Delivery Mode", Type: "select", Options: []string{"Pull", "Push Webhook", "BigQuery Sink"}},
				{Key: "exactlyOnce", Label: "Exactly-Once Delivery", Type: "boolean"},
			},
			Protocols: []string{"gRPC", "HTTPS"},
			Documentation: "Ideal for multi-subscriber fan-out pipelines without managing broker clusters.",
		},
		{
			ID: "event-bus", Name: "Event Bus", Category: "Messaging", Kind: "HLD", Icon: "Share2", Color: "#d946ef",
			Description: "Schema-validated domain event router connecting bounded contexts.",
			Responsibilities: []string{"Event routing", "Schema registry", "Filtering rules"},
			DefaultConfig: map[string]interface{}{"schemaValidation": true, "retryAttempts": 3},
			InspectorFields: []InspectorField{
				{Key: "schemaValidation", Label: "Schema Registry", Type: "boolean"},
				{Key: "retryAttempts", Label: "Max Retries", Type: "number"},
			},
			Protocols: []string{"CloudEvents"},
			Documentation: "Enforce backward-compatible event schemas using Avro or Protobuf.",
		},

		// Storage
		{
			ID: "object-storage", Name: "Object Storage", Category: "Storage", Kind: "HLD", Icon: "Archive", Color: "#10b981",
			Description: "S3-compatible durable object store for media, backups, and static uploads.",
			Responsibilities: []string{"11-9s durability", "Presigned URLs", "Lifecycle tiering"},
			DefaultConfig: map[string]interface{}{"versioning": true, "replication": "Cross-Region", "presignedUploads": true},
			InspectorFields: []InspectorField{
				{Key: "versioning", Label: "Object Versioning", Type: "boolean"},
				{Key: "replication", Label: "Replication", Type: "select", Options: []string{"Single-Region", "Cross-Region"}},
				{Key: "presignedUploads", Label: "Direct Presigned Uploads", Type: "boolean"},
			},
			Protocols: []string{"S3 / HTTPS"},
			Documentation: "Upload media directly from clients via presigned URLs so app servers stay off the data plane.",
		},
		{
			ID: "block-storage", Name: "Block Storage", Category: "Storage", Kind: "HLD", Icon: "HardDriveDownload", Color: "#14b8a6",
			Description: "Low-latency NVMe/SSD block volumes attached to databases and stateful workloads.",
			Responsibilities: []string{"High IOPS", "Point-in-time snapshots", "Encryption at rest"},
			DefaultConfig: map[string]interface{}{"iops": 16000, "encryption": true},
			InspectorFields: []InspectorField{
				{Key: "iops", Label: "Provisioned IOPS", Type: "number"},
				{Key: "encryption", Label: "KMS Encryption", Type: "boolean"},
			},
			Protocols: []string{"NVMe / iSCSI"},
			Documentation: "Monitor IOPS and disk queue depth to catch database checkpoint stalls early.",
		},
		{
			ID: "file-storage", Name: "File Storage", Category: "Storage", Kind: "HLD", Icon: "FolderOpen", Color: "#059669",
			Description: "Shared POSIX network filesystem (EFS/NFS) for multi-pod shared assets.",
			Responsibilities: []string{"POSIX semantics", "Multi-AZ mount", "Shared config/assets"},
			DefaultConfig: map[string]interface{}{"throughputMode": "Elastic", "multiAz": true},
			InspectorFields: []InspectorField{
				{Key: "throughputMode", Label: "Throughput Mode", Type: "select", Options: []string{"Bursting", "Elastic", "Provisioned"}},
				{Key: "multiAz", Label: "Multi-AZ", Type: "boolean"},
			},
			Protocols: []string{"NFSv4"},
			Documentation: "Prefer Object Storage over shared NFS when POSIX locking is unnecessary.",
		},
		{
			ID: "data-lake", Name: "Data Lake", Category: "Storage", Kind: "HLD", Icon: "Waves", Color: "#0284c7",
			Description: "Columnar Parquet/Iceberg analytical lakehouse for petabyte-scale BI and ML.",
			Responsibilities: []string{"Batch & stream sink", "Columnar storage", "Time-travel queries"},
			DefaultConfig: map[string]interface{}{"format": "Apache Iceberg", "partitionBy": "day"},
			InspectorFields: []InspectorField{
				{Key: "format", Label: "Table Format", Type: "select", Options: []string{"Apache Iceberg", "Delta Lake", "Parquet Raw"}},
				{Key: "partitionBy", Label: "Time Partitioning", Type: "select", Options: []string{"hour", "day", "month"}},
			},
			Protocols: []string{"S3 / Trino / Spark"},
			Documentation: "Compact small streaming files regularly to maintain fast analytical query scans.",
		},

		// Architecture
		{
			ID: "microservices", Name: "Microservices", Category: "Architecture", Kind: "HLD", Icon: "Boxes", Color: "#8b5cf6",
			Description: "Independently deployable domain services with bounded contexts and own databases.",
			Responsibilities: []string{"Domain isolation", "Independent scaling", "Fault containment"},
			DefaultConfig: map[string]interface{}{"replicas": 3, "communication": "gRPC + Kafka"},
			InspectorFields: []InspectorField{
				{Key: "replicas", Label: "Service Replicas", Type: "number"},
				{Key: "communication", Label: "IPC Style", Type: "select", Options: []string{"REST", "gRPC", "gRPC + Kafka"}},
			},
			Protocols: []string{"gRPC", "REST"},
			Documentation: "Avoid distributed monoliths by keeping databases private per service.",
		},
		{
			ID: "monolith", Name: "Modular Monolith", Category: "Architecture", Kind: "HLD", Icon: "Box", Color: "#64748b",
			Description: "Single deployable unit with clean internal module boundaries and shared ACID DB.",
			Responsibilities: []string{"Simple deployment", "Zero network hops", "ACID transactions"},
			DefaultConfig: map[string]interface{}{"replicas": 2, "verticalTier": "Large"},
			InspectorFields: []InspectorField{
				{Key: "replicas", Label: "Horizontal Instances", Type: "number"},
				{Key: "verticalTier", Label: "Compute Tier", Type: "select", Options: []string{"Medium", "Large", "XLarge"}},
			},
			Protocols: []string{"HTTPS"},
			Documentation: "Often the optimal starting architecture before splitting out high-scale bottlenecks.",
		},
		{
			ID: "service-discovery", Name: "Service Discovery", Category: "Architecture", Kind: "HLD", Icon: "Compass", Color: "#a855f7",
			Description: "Dynamic service registry (Consul/etcd/K8s CoreDNS) tracking healthy instances.",
			Responsibilities: []string{"Endpoint registration", "Health heartbeats", "Client-side routing"},
			DefaultConfig: map[string]interface{}{"backend": "Kubernetes CoreDNS", "heartbeatSec": 5},
			InspectorFields: []InspectorField{
				{Key: "backend", Label: "Registry", Type: "select", Options: []string{"Kubernetes CoreDNS", "Consul", "etcd", "Eureka"}},
				{Key: "heartbeatSec", Label: "Heartbeat (s)", Type: "number"},
			},
			Protocols: []string{"DNS", "gRPC"},
			Documentation: "Cache service endpoints locally with short TTLs so registry hiccups do not stall calls.",
		},
		{
			ID: "config-server", Name: "Config Server", Category: "Architecture", Kind: "HLD", Icon: "Sliders", Color: "#94a3b8",
			Description: "Centralized dynamic configuration, feature flags, and secret distribution.",
			Responsibilities: []string{"Feature flags", "Hot config reload", "Secret rotation"},
			DefaultConfig: map[string]interface{}{"hotReload": true, "secretStore": "Vault"},
			InspectorFields: []InspectorField{
				{Key: "hotReload", Label: "Live Push Updates", Type: "boolean"},
				{Key: "secretStore", Label: "Secrets Backend", Type: "select", Options: []string{"Vault", "AWS Secrets Manager", "GCP Secret Manager"}},
			},
			Protocols: []string{"HTTPS / SSE"},
			Documentation: "Always keep safe fallback defaults in services if the config server is unreachable.",
		},
		{
			ID: "auth-service", Name: "Authentication Service", Category: "Architecture", Kind: "HLD", Icon: "Lock", Color: "#f43f5e",
			Description: "Identity provider issuing signed JWTs, managing OAuth2/OIDC, RBAC, and sessions.",
			Responsibilities: []string{"JWT / OIDC issuance", "RBAC enforcement", "Token revocation"},
			DefaultConfig: map[string]interface{}{"protocol": "OIDC + JWT", "mfa": true, "replicas": 2},
			InspectorFields: []InspectorField{
				{Key: "protocol", Label: "Auth Protocol", Type: "select", Options: []string{"OIDC + JWT", "Session Cookie", "mTLS"}},
				{Key: "mfa", Label: "MFA Supported", Type: "boolean"},
				{Key: "replicas", Label: "Replicas", Type: "number"},
			},
			Protocols: []string{"OAuth2", "OIDC"},
			Documentation: "Verify stateless JWT signatures at the API Gateway and use Redis for fast token revocation checks.",
		},

		// Observability
		{
			ID: "prometheus", Name: "Prometheus", Category: "Observability", Kind: "HLD", Icon: "Gauge", Color: "#e11d48",
			Description: "Time-series metrics scraper tracking RED/USE metrics and alert rules.",
			Responsibilities: []string{"Metrics scraping", "PromQL alerts", "SLO burn rates"},
			DefaultConfig: map[string]interface{}{"scrapeIntervalSec": 15, "retentionDays": 15},
			InspectorFields: []InspectorField{
				{Key: "scrapeIntervalSec", Label: "Scrape Interval (s)", Type: "number"},
				{Key: "retentionDays", Label: "Retention (Days)", Type: "number"},
			},
			Protocols: []string{"HTTP /metrics"},
			Documentation: "Avoid high-cardinality labels like user_id on Prometheus counters.",
		},
		{
			ID: "grafana", Name: "Grafana", Category: "Observability", Kind: "HLD", Icon: "BarChart3", Color: "#f97316",
			Description: "Unified observability dashboards correlating metrics, logs, and traces.",
			Responsibilities: []string{"Golden signals dashboards", "On-call alerting", "Trace drilldown"},
			DefaultConfig: map[string]interface{}{"dashboards": "Golden Signals", "alertChannels": "PagerDuty + Slack"},
			InspectorFields: []InspectorField{
				{Key: "dashboards", Label: "Dashboard Pack", Type: "select", Options: []string{"Golden Signals", "Kubernetes Cluster", "DB & Cache Deep Dive"}},
				{Key: "alertChannels", Label: "Alert Routing", Type: "text"},
			},
			Protocols: []string{"HTTPS"},
			Documentation: "Display latency p95/p99, error rate, throughput, and saturation on every service dashboard.",
		},
		{
			ID: "opentelemetry", Name: "OpenTelemetry", Category: "Observability", Kind: "HLD", Icon: "Radar", Color: "#38bdf8",
			Description: "Vendor-neutral distributed tracing collector propagating traceparent headers.",
			Responsibilities: []string{"Distributed tracing", "Span sampling", "Context propagation"},
			DefaultConfig: map[string]interface{}{"samplingPct": 10, "tailSampling": true},
			InspectorFields: []InspectorField{
				{Key: "samplingPct", Label: "Head Sampling %", Type: "number"},
				{Key: "tailSampling", Label: "Tail Error Sampling", Type: "boolean"},
			},
			Protocols: []string{"OTLP / gRPC"},
			Documentation: "Tail-based sampling ensures 100% of error and high-latency traces are captured.",
		},
		{
			ID: "logging", Name: "Centralized Logging", Category: "Observability", Kind: "HLD", Icon: "FileText", Color: "#94a3b8",
			Description: "Structured JSON log aggregation pipeline (Loki/ELK) with correlation IDs.",
			Responsibilities: []string{"Structured logs", "Log indexing", "Audit retention"},
			DefaultConfig: map[string]interface{}{"stack": "Grafana Loki", "retentionDays": 30},
			InspectorFields: []InspectorField{
				{Key: "stack", Label: "Log Engine", Type: "select", Options: []string{"Grafana Loki", "ELK Stack", "Datadog Logs"}},
				{Key: "retentionDays", Label: "Retention (Days)", Type: "number"},
			},
			Protocols: []string{"HTTP / FluentBit"},
			Documentation: "Always include request_id and trace_id in structured JSON logs.",
		},
		{
			ID: "monitoring", Name: "Synthetic Monitoring", Category: "Observability", Kind: "HLD", Icon: "HeartPulse", Color: "#10b981",
			Description: "External multi-region probes testing uptime, SSL expiry, and API SLAs.",
			Responsibilities: []string{"Uptime probing", "Latency baseline", "Incident paging"},
			DefaultConfig: map[string]interface{}{"probeIntervalSec": 30, "regions": 5},
			InspectorFields: []InspectorField{
				{Key: "probeIntervalSec", Label: "Probe Interval (s)", Type: "number"},
				{Key: "regions", Label: "Probe Regions", Type: "number"},
			},
			Protocols: []string{"HTTPS"},
			Documentation: "Run probes from outside your cloud provider to catch DNS and edge routing outages.",
		},

		// Cloud Infrastructure
		{
			ID: "kubernetes", Name: "Kubernetes", Category: "Cloud Infrastructure", Kind: "HLD", Icon: "Ship", Color: "#3b82f6",
			Description: "Container orchestration cluster with HPA, pod disruption budgets, and multi-AZ nodes.",
			Responsibilities: []string{"Pod scheduling", "Self-healing", "Rolling deployments"},
			DefaultConfig: map[string]interface{}{"multiAz": true, "minNodes": 3, "hpaEnabled": true},
			InspectorFields: []InspectorField{
				{Key: "multiAz", Label: "Multi-AZ Cluster", Type: "boolean"},
				{Key: "minNodes", Label: "Min Worker Nodes", Type: "number"},
				{Key: "hpaEnabled", Label: "Horizontal Pod Autoscaler", Type: "boolean"},
			},
			Protocols: []string{"K8s API"},
			Documentation: "Configure PodDisruptionBudgets and readinessProbes to guarantee zero-downtime rollouts.",
		},
		{
			ID: "docker", Name: "Docker Container", Category: "Cloud Infrastructure", Kind: "HLD", Icon: "Package", Color: "#0ea5e9",
			Description: "Immutable OCI runtime image packaging service binaries and dependencies.",
			Responsibilities: []string{"Process isolation", "Deterministic builds", "Resource limits"},
			DefaultConfig: map[string]interface{}{"memoryLimitMb": 1024, "cpuLimit": "1.0"},
			InspectorFields: []InspectorField{
				{Key: "memoryLimitMb", Label: "Memory Limit (MB)", Type: "number"},
				{Key: "cpuLimit", Label: "CPU Limit", Type: "text"},
			},
			Protocols: []string{"OCI"},
			Documentation: "Use multi-stage builds and distroless images to minimize attack surface.",
		},
		{
			ID: "aws-cloud", Name: "AWS Region", Category: "Cloud Infrastructure", Kind: "HLD", Icon: "Cloud", Color: "#f59e0b",
			Description: "Multi-AZ cloud region hosting VPC subnets, NAT gateways, and managed services.",
			Responsibilities: []string{"Network isolation", "Multi-AZ durability", "IAM boundaries"},
			DefaultConfig: map[string]interface{}{"region": "us-east-1", "availabilityZones": 3},
			InspectorFields: []InspectorField{
				{Key: "region", Label: "Region", Type: "text"},
				{Key: "availabilityZones", Label: "Availability Zones", Type: "number"},
			},
			Protocols: []string{"VPC"},
			Documentation: "Deploy stateful databases across 3 AZs and keep them in private subnets.",
		},
		{
			ID: "gcp-cloud", Name: "Google Cloud", Category: "Cloud Infrastructure", Kind: "HLD", Icon: "CloudCog", Color: "#4285f4",
			Description: "Global VPC cloud region with Cloud Run, GKE, Spanner, and Anycast load balancing.",
			Responsibilities: []string{"Global Anycast ingress", "GKE workloads", "Managed storage"},
			DefaultConfig: map[string]interface{}{"region": "us-central1", "globalLoadBalancing": true},
			InspectorFields: []InspectorField{
				{Key: "region", Label: "Region", Type: "text"},
				{Key: "globalLoadBalancing", Label: "Global Anycast LB", Type: "boolean"},
			},
			Protocols: []string{"VPC"},
			Documentation: "Leverage global Anycast VIPs for seamless cross-region failover.",
		},
		{
			ID: "azure-cloud", Name: "Azure Cloud", Category: "Cloud Infrastructure", Kind: "HLD", Icon: "CloudLightning", Color: "#0078d4",
			Description: "Enterprise cloud region with AKS, Front Door, and Cosmos DB geo-replication.",
			Responsibilities: []string{"VNet isolation", "Enterprise identity", "Geo-redundancy"},
			DefaultConfig: map[string]interface{}{"region": "eastus", "zones": 3},
			InspectorFields: []InspectorField{
				{Key: "region", Label: "Region", Type: "text"},
				{Key: "zones", Label: "Availability Zones", Type: "number"},
			},
			Protocols: []string{"VNet"},
			Documentation: "Pair Azure Front Door with multi-region active-active origins.",
		},

		// LLD UML Components
		{
			ID: "uml-class", Name: "UML Class", Category: "UML", Kind: "LLD", Icon: "BoxSelect", Color: "#6366f1",
			Description: "Concrete class with encapsulated fields, constructors, and methods.",
			Responsibilities: []string{"State encapsulation", "Single responsibility", "Method contracts"},
			DefaultConfig: map[string]interface{}{"stereotype": "class", "fields": []string{"- id: string", "- status: Status"}, "methods": []string{"+ execute(): void"}},
			InspectorFields: []InspectorField{
				{Key: "stereotype", Label: "Stereotype", Type: "select", Options: []string{"class", "service", "repository", "entity", "strategy"}},
			},
			Protocols: []string{"OOP"},
			Documentation: "Follow Single Responsibility Principle: keep each class focused on one reason to change.",
		},
		{
			ID: "uml-interface", Name: "UML Interface", Category: "UML", Kind: "LLD", Icon: "Shapes", Color: "#a855f7",
			Description: "Behavioral contract enabling polymorphism and Dependency Inversion.",
			Responsibilities: []string{"Define contract", "Decouple callers", "Enable mocking/testing"},
			DefaultConfig: map[string]interface{}{"stereotype": "interface", "methods": []string{"+ handle(ctx): Result"}},
			InspectorFields: []InspectorField{
				{Key: "stereotype", Label: "Stereotype", Type: "select", Options: []string{"interface", "abstract"}},
			},
			Protocols: []string{"OOP"},
			Documentation: "Keep interfaces cohesive (Interface Segregation Principle).",
		},
		{
			ID: "uml-abstract", Name: "Abstract Class", Category: "UML", Kind: "LLD", Icon: "Layers3", Color: "#ec4899",
			Description: "Base class sharing common template logic while deferring hooks to subclasses.",
			Responsibilities: []string{"Template method pattern", "Shared invariants"},
			DefaultConfig: map[string]interface{}{"stereotype": "abstract", "methods": []string{"# validate(): bool", "+ run(): void"}},
			InspectorFields: []InspectorField{
				{Key: "stereotype", Label: "Stereotype", Type: "select", Options: []string{"abstract"}},
			},
			Protocols: []string{"OOP"},
			Documentation: "Prefer composition over deep inheritance hierarchies.",
		},
		{
			ID: "uml-enum", Name: "Enum / Value Object", Category: "UML", Kind: "LLD", Icon: "ListChecks", Color: "#14b8a6",
			Description: "Immutable domain state enumeration or value type.",
			Responsibilities: []string{"Type safety", "Finite state representation"},
			DefaultConfig: map[string]interface{}{"stereotype": "enum", "fields": []string{"PENDING", "ACTIVE", "COMPLETED"}},
			InspectorFields: []InspectorField{
				{Key: "stereotype", Label: "Stereotype", Type: "select", Options: []string{"enum", "value-object"}},
			},
			Protocols: []string{"OOP"},
			Documentation: "Use enums and value objects to eliminate primitive obsession.",
		},
	}
}
