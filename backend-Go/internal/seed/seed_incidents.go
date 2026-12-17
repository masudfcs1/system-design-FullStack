package seed

import (
	"context"
	"encoding/json"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/simulation"
)

func seedIncidents(ctx context.Context, client *db.PrismaClient) {
	type incSeed struct {
		Slug, Title, Category, Summary, Context string
		Diff                                    db.Difficulty
		XP                                      int
		Rules                                   simulation.SimulationRules
		Actions                                 []map[string]string
	}

	allActions := map[string]map[string]string{
		"introduce_cache":      {"id": "introduce_cache", "label": "Introduce Redis Cache", "desc": "Deploy cache-aside Redis cluster to offload hot reads.", "category": "Caching"},
		"warm_cache":           {"id": "warm_cache", "label": "Warm Cache Keys", "desc": "Pre-populate hot keys before routing full read load.", "category": "Caching"},
		"enable_redis_cluster": {"id": "enable_redis_cluster", "label": "Failover / Restore Redis Cluster", "desc": "Promote Redis replica & enable Sentinel auto-failover.", "category": "Caching"},
		"add_read_replica":     {"id": "add_read_replica", "label": "Add DB Read Replica", "desc": "Route SELECT read traffic to a newly provisioned replica.", "category": "Database"},
		"increase_pool":        {"id": "increase_pool", "label": "Tune PgBouncer Pool", "desc": "Enable transaction pooling and raise max DB pool slots.", "category": "Database"},
		"scale_compute":        {"id": "scale_compute", "label": "Scale App Servers (2x -> 6x)", "desc": "Horizontally scale stateless compute pods.", "category": "Compute"},
		"restart_service":      {"id": "restart_service", "label": "Rolling Restart Service", "desc": "Perform zero-downtime rolling restart of leaking pods.", "category": "Compute"},
		"tune_gc_memory":       {"id": "tune_gc_memory", "label": "Cap Heap & Fix Leak Config", "desc": "Apply bounded buffer limits and GC thresholds.", "category": "Compute"},
		"enable_rate_limiter":  {"id": "enable_rate_limiter", "label": "Enable Gateway Rate Limiter", "desc": "Throttle abusive/burst clients at API Gateway.", "category": "Traffic"},
		"enable_waf_shield":    {"id": "enable_waf_shield", "label": "Activate Edge WAF / DDoS Shield", "desc": "Drop malicious L7 bot floods at CDN/WAF edge.", "category": "Traffic"},
		"enable_circuit_breaker": {"id": "enable_circuit_breaker", "label": "Enable Circuit Breaker", "desc": "Fail fast on degraded dependencies with cached fallback.", "category": "Resilience"},
		"scale_consumers":      {"id": "scale_consumers", "label": "Scale Kafka Partitions & Consumers", "desc": "Increase consumer group concurrency to drain backlog.", "category": "Messaging"},
		"enable_dlq":           {"id": "enable_dlq", "label": "Route Poison Pills to DLQ", "desc": "Isolate malformed messages into Dead-Letter Queue.", "category": "Messaging"},
		"failover_region":      {"id": "failover_region", "label": "Execute Multi-Region DNS Failover", "desc": "Shift traffic to healthy standby region.", "category": "Traffic"},
		"failover_cdn":         {"id": "failover_cdn", "label": "Switch to Secondary CDN Origin Shield", "desc": "Reroute edge POPs to backup CDN provider + origin shield.", "category": "Caching"},
	}

	pick := func(keys ...string) []map[string]string {
		out := make([]map[string]string, 0, len(keys))
		for _, k := range keys {
			if a, ok := allActions[k]; ok {
				out = append(out, a)
			}
		}
		return out
	}

	scenarios := []incSeed{
		{
			Slug: "database-overload", Title: "Database Overload", Category: "Database", Diff: db.DifficultyMedium, XP: 200,
			Summary: "Primary PostgreSQL CPU & connection pool hit 99% during a viral campaign.",
			Context: "Your read-heavy product catalog API is experiencing 1,200ms+ p95 latency and 504 timeouts. Every catalog lookup hits PostgreSQL directly without caching.",
			Rules: simulation.SimulationRules{
				FaultType: "db_overload", BaseRPS: 4000, PeakRPS: 14000, TargetComponent: "postgresql-primary",
				EffectiveActions:  []string{"introduce_cache", "add_read_replica"},
				ExpectedRootCause: "Uncached read traffic saturated PostgreSQL connection pool and CPU",
				RootCauseKeywords: []string{"cache", "pool", "connection", "read", "replica"},
			},
			Actions: pick("introduce_cache", "add_read_replica", "increase_pool", "scale_compute", "restart_service"),
		},
		{
			Slug: "redis-cache-failure", Title: "Redis Cache Failure", Category: "Caching", Diff: db.DifficultyMedium, XP: 200,
			Summary: "Single-node Redis crashed, causing a thundering herd directly onto PostgreSQL.",
			Context: "Cache hit ratio dropped from 95% to 0% instantaneously. Downstream DB connections are spiking while app servers retry failed Redis lookups.",
			Rules: simulation.SimulationRules{
				FaultType: "cache_failure", BaseRPS: 5500, PeakRPS: 13000, TargetComponent: "redis-cache",
				EffectiveActions:  []string{"enable_redis_cluster", "warm_cache"},
				ExpectedRootCause: "Single Redis node failed without Sentinel/Cluster HA, triggering cache stampede",
				RootCauseKeywords: []string{"redis", "single", "stampede", "cluster", "failover"},
			},
			Actions: pick("enable_redis_cluster", "warm_cache", "enable_circuit_breaker", "scale_compute"),
		},
		{
			Slug: "api-gateway-bottleneck", Title: "API Gateway Bottleneck", Category: "Ingress", Diff: db.DifficultyEasy, XP: 160,
			Summary: "Synchronous auth checks & unthrottled bursts are choking the API Gateway.",
			Context: "Gateway CPU reached 97% with rising 502/429 responses while backend compute and DB remain largely idle.",
			Rules: simulation.SimulationRules{
				FaultType: "gateway_bottleneck", BaseRPS: 7000, PeakRPS: 18000, TargetComponent: "api-gateway",
				EffectiveActions:  []string{"scale_compute", "enable_rate_limiter"},
				ExpectedRootCause: "Gateway tier lacked horizontal scaling and rate limiting under burst ingress",
				RootCauseKeywords: []string{"gateway", "rate", "scale", "ingress"},
			},
			Actions: pick("scale_compute", "enable_rate_limiter", "enable_circuit_breaker", "add_read_replica"),
		},
		{
			Slug: "traffic-spike", Title: "Flash-Sale Traffic Spike", Category: "Scalability", Diff: db.DifficultyMedium, XP: 210,
			Summary: "10x flash-sale surge hits checkout and product APIs simultaneously.",
			Context: "Traffic jumped from 2,000 RPS to 22,000 RPS in 30 seconds after a push notification blast.",
			Rules: simulation.SimulationRules{
				FaultType: "traffic_spike", BaseRPS: 3000, PeakRPS: 22000, TargetComponent: "app-server",
				EffectiveActions:  []string{"scale_compute", "introduce_cache", "enable_rate_limiter"},
				ExpectedRootCause: "Sudden 10x burst overwhelmed fixed compute replicas and uncached read paths",
				RootCauseKeywords: []string{"spike", "scale", "cache", "rate"},
			},
			Actions: pick("scale_compute", "introduce_cache", "enable_rate_limiter", "restart_service"),
		},
		{
			Slug: "kafka-consumer-lag", Title: "Kafka Consumer Lag", Category: "Messaging", Diff: db.DifficultyMedium, XP: 200,
			Summary: "Event backlog climbed past 60,000 messages due to under-partitioned consumers and poison pills.",
			Context: "Order confirmation emails and billing webhooks are delayed by 25 minutes as a malformed event stalls one consumer partition.",
			Rules: simulation.SimulationRules{
				FaultType: "kafka_lag", BaseRPS: 6000, PeakRPS: 11000, TargetComponent: "kafka-cluster",
				EffectiveActions:  []string{"scale_consumers", "enable_dlq"},
				ExpectedRootCause: "Insufficient consumer concurrency and blocking poison-pill message without DLQ",
				RootCauseKeywords: []string{"consumer", "partition", "poison", "dlq", "lag"},
			},
			Actions: pick("scale_consumers", "enable_dlq", "restart_service", "introduce_cache"),
		},
		{
			Slug: "database-replication-failure", Title: "Database Replication Failure", Category: "Database", Diff: db.DifficultyHard, XP: 240,
			Summary: "WAL replication lag exceeded 45 seconds, returning stale reads and failing writes.",
			Context: "Heavy batch writes flooded the primary DB, starving replication slots and disconnecting read replicas.",
			Rules: simulation.SimulationRules{
				FaultType: "replication_lag", BaseRPS: 5000, PeakRPS: 12000, TargetComponent: "postgresql-replica",
				EffectiveActions:  []string{"increase_pool", "introduce_cache", "add_read_replica"},
				ExpectedRootCause: "Heavy unthrottled write/read pressure caused WAL replication lag and stale reads",
				RootCauseKeywords: []string{"replication", "lag", "wal", "cache", "replica"},
			},
			Actions: pick("increase_pool", "introduce_cache", "add_read_replica", "enable_circuit_breaker"),
		},
		{
			Slug: "regional-outage", Title: "Cloud Region Outage", Category: "High Availability", Diff: db.DifficultyHard, XP: 260,
			Summary: "Primary us-east-1 availability zone lost network connectivity, dropping 80% of requests.",
			Context: "Synthetic probes from 5 external regions report 5xx errors in us-east-1 while eu-west-1 standby is healthy.",
			Rules: simulation.SimulationRules{
				FaultType: "regional_outage", BaseRPS: 8000, PeakRPS: 15000, TargetComponent: "us-east-1-edge",
				EffectiveActions:  []string{"failover_region", "enable_circuit_breaker"},
				ExpectedRootCause: "Primary cloud region failed without automated GeoDNS traffic evacuation",
				RootCauseKeywords: []string{"region", "failover", "dns", "outage"},
			},
			Actions: pick("failover_region", "enable_circuit_breaker", "scale_compute", "restart_service"),
		},
		{
			Slug: "network-latency", Title: "Cross-AZ Network Latency", Category: "Networking", Diff: db.DifficultyMedium, XP: 190,
			Summary: "Packet loss between app pods and DB caused p95 latency to spike above 1,100ms.",
			Context: "Chatty N+1 queries combined with cross-AZ RTT spikes are tying up worker threads.",
			Rules: simulation.SimulationRules{
				FaultType: "network_latency", BaseRPS: 4500, PeakRPS: 9500, TargetComponent: "service-mesh",
				EffectiveActions:  []string{"introduce_cache", "enable_circuit_breaker", "increase_pool"},
				ExpectedRootCause: "Cross-AZ network degradation amplified chatty uncached DB round-trips",
				RootCauseKeywords: []string{"latency", "cache", "timeout", "circuit", "pool"},
			},
			Actions: pick("introduce_cache", "enable_circuit_breaker", "increase_pool", "restart_service"),
		},
		{
			Slug: "memory-exhaustion", Title: "Service Memory Exhaustion (OOM)", Category: "Compute", Diff: db.DifficultyMedium, XP: 200,
			Summary: "Unbounded in-process payload buffering is triggering OOMKills across app servers.",
			Context: "Pod memory climbs steadily to 98% followed by crash loops and 502 errors during GC pauses.",
			Rules: simulation.SimulationRules{
				FaultType: "memory_leak", BaseRPS: 4000, PeakRPS: 9000, TargetComponent: "app-server",
				EffectiveActions:  []string{"tune_gc_memory", "restart_service", "scale_compute"},
				ExpectedRootCause: "Unbounded in-memory buffering caused heap exhaustion and GC thrashing",
				RootCauseKeywords: []string{"memory", "oom", "leak", "heap", "gc"},
			},
			Actions: pick("tune_gc_memory", "restart_service", "scale_compute", "introduce_cache"),
		},
		{
			Slug: "payment-service-failure", Title: "Payment PSP Outage", Category: "Resilience", Diff: db.DifficultyHard, XP: 250,
			Summary: "External payment gateway is timing out after 30s, blocking checkout worker threads.",
			Context: "Without circuit breakers, checkout threads hang waiting on the failing PSP and starve unrelated endpoints.",
			Rules: simulation.SimulationRules{
				FaultType: "cascading_failure", BaseRPS: 3500, PeakRPS: 8500, TargetComponent: "payment-service",
				EffectiveActions:  []string{"enable_circuit_breaker", "enable_dlq", "scale_compute"},
				ExpectedRootCause: "Missing circuit breaker & timeout isolation caused PSP timeouts to exhaust checkout threads",
				RootCauseKeywords: []string{"circuit", "timeout", "payment", "psp", "thread"},
			},
			Actions: pick("enable_circuit_breaker", "enable_dlq", "scale_compute", "restart_service"),
		},
		{
			Slug: "distributed-lock-failure", Title: "Distributed Lock Contention", Category: "Distributed Systems", Diff: db.DifficultyHard, XP: 240,
			Summary: "Coarse-grained Redis lock leases stalled inventory updates under concurrent retries.",
			Context: "Workers holding long-TTL locks crashed mid-flight, blocking thousands of queued reservations.",
			Rules: simulation.SimulationRules{
				FaultType: "lock_contention", BaseRPS: 4200, PeakRPS: 10000, TargetComponent: "redis-lock-manager",
				EffectiveActions:  []string{"enable_redis_cluster", "enable_circuit_breaker", "increase_pool"},
				ExpectedRootCause: "Coarse lock contention and missing lease/fencing fallback stalled worker throughput",
				RootCauseKeywords: []string{"lock", "redis", "lease", "contention"},
			},
			Actions: pick("enable_redis_cluster", "enable_circuit_breaker", "increase_pool", "restart_service"),
		},
		{
			Slug: "queue-backlog", Title: "Async Worker Queue Backlog", Category: "Messaging", Diff: db.DifficultyEasy, XP: 170,
			Summary: "Video thumbnail & webhook jobs backed up to 50,000+ pending items in SQS/RabbitMQ.",
			Context: "Producer ingestion rate doubled while fixed worker pool concurrency stayed at 2 instances.",
			Rules: simulation.SimulationRules{
				FaultType: "queue_backlog", BaseRPS: 5000, PeakRPS: 12000, TargetComponent: "sqs-worker-pool",
				EffectiveActions:  []string{"scale_consumers", "enable_dlq"},
				ExpectedRootCause: "Under-scaled worker consumer pool could not keep pace with producer enqueue rate",
				RootCauseKeywords: []string{"worker", "consumer", "scale", "queue", "backlog"},
			},
			Actions: pick("scale_consumers", "enable_dlq", "scale_compute", "warm_cache"),
		},
		{
			Slug: "cdn-failure", Title: "CDN Edge PoP Failure", Category: "Edge & Caching", Diff: db.DifficultyMedium, XP: 190,
			Summary: "Primary CDN invalidated edge caches, flooding origin web servers with asset requests.",
			Context: "Origin bandwidth spiked 12x as every browser image/JS request bypassed edge POPs.",
			Rules: simulation.SimulationRules{
				FaultType: "cdn_failure", BaseRPS: 9000, PeakRPS: 24000, TargetComponent: "cdn-edge",
				EffectiveActions:  []string{"failover_cdn", "enable_rate_limiter", "scale_compute"},
				ExpectedRootCause: "Primary CDN miss storm overwhelmed origin servers without origin shield or secondary CDN",
				RootCauseKeywords: []string{"cdn", "origin", "cache", "shield", "failover"},
			},
			Actions: pick("failover_cdn", "enable_rate_limiter", "scale_compute", "introduce_cache"),
		},
		{
			Slug: "cascading-service-failure", Title: "Cascading Microservice Failure", Category: "Resilience", Diff: db.DifficultyExpert, XP: 280,
			Summary: "Retry storms from downstream failures are knocking over every upstream microservice.",
			Context: "A slow recommendation service triggered aggressive client retries (3x amplification), collapsing the API Gateway and DB.",
			Rules: simulation.SimulationRules{
				FaultType: "cascading_failure", BaseRPS: 6000, PeakRPS: 18000, TargetComponent: "recommendation-svc",
				EffectiveActions:  []string{"enable_circuit_breaker", "enable_rate_limiter", "introduce_cache"},
				ExpectedRootCause: "Unbounded retry storm without circuit breakers or fallback caches cascaded across services",
				RootCauseKeywords: []string{"retry", "cascade", "circuit", "breaker", "fallback"},
			},
			Actions: pick("enable_circuit_breaker", "enable_rate_limiter", "introduce_cache", "scale_compute"),
		},
		{
			Slug: "ddos-simulation", Title: "Layer-7 DDoS Flood", Category: "Security", Diff: db.DifficultyHard, XP: 250,
			Summary: "Botnet traffic at 40K RPS is targeting expensive search endpoints to exhaust CPU & DB.",
			Context: "Legitimate users cannot log in while unauthenticated search requests saturate app servers and database connections.",
			Rules: simulation.SimulationRules{
				FaultType: "ddos", BaseRPS: 15000, PeakRPS: 40000, TargetComponent: "edge-waf",
				EffectiveActions:  []string{"enable_waf_shield", "enable_rate_limiter", "introduce_cache"},
				ExpectedRootCause: "Unmitigated L7 botnet flood bypassed edge WAF and rate limits to saturate compute/DB",
				RootCauseKeywords: []string{"ddos", "waf", "rate", "bot", "edge"},
			},
			Actions: pick("enable_waf_shield", "enable_rate_limiter", "introduce_cache", "scale_compute"),
		},
	}

	baseArchJSON, _ := json.Marshal(map[string]interface{}{
		"nodes": []map[string]interface{}{
			{"id": "gateway", "label": "API Gateway", "type": "api-gateway", "x": 80, "y": 140},
			{"id": "app", "label": "App Cluster", "type": "app-server", "x": 300, "y": 140},
			{"id": "cache", "label": "Redis Cache", "type": "redis", "x": 520, "y": 50},
			{"id": "db", "label": "PostgreSQL", "type": "postgresql", "x": 520, "y": 230},
			{"id": "queue", "label": "Kafka / Queue", "type": "kafka", "x": 740, "y": 140},
		},
		"edges": []map[string]string{
			{"source": "gateway", "target": "app", "label": "HTTP"},
			{"source": "app", "target": "cache", "label": "RESP"},
			{"source": "app", "target": "db", "label": "SQL"},
			{"source": "app", "target": "queue", "label": "Events"},
		},
	})
	rubricJSON, _ := json.Marshal([]string{"Root cause accuracy (25%)", "Remediation correctness (35%)", "Latency & availability recovery (25%)", "Cost efficiency (15%)"})

	existingList, _ := client.Incident.FindMany().Exec(ctx)
	existingSlugs := make(map[string]bool, len(existingList))
	for _, ei := range existingList {
		existingSlugs[ei.Slug] = true
	}
	if len(existingSlugs) >= len(scenarios) {
		return
	}

	for _, sc := range scenarios {
		if existingSlugs[sc.Slug] {
			continue
		}
		rulesJSON, _ := json.Marshal(sc.Rules)
		actionsJSON, _ := json.Marshal(sc.Actions)
		expectedJSON, _ := json.Marshal(sc.Rules.EffectiveActions)
		failJSON, _ := json.Marshal(map[string]interface{}{
			"faultType": sc.Rules.FaultType,
			"target":    sc.Rules.TargetComponent,
		})

		_, _ = client.Incident.CreateOne(
			db.Incident.Slug.Set(sc.Slug),
			db.Incident.Title.Set(sc.Title),
			db.Incident.Category.Set(sc.Category),
			db.Incident.Summary.Set(sc.Summary),
			db.Incident.ScenarioContext.Set(sc.Context),
			db.Incident.InitialArchitecture.Set(db.JSON(baseArchJSON)),
			db.Incident.FailureConditions.Set(db.JSON(failJSON)),
			db.Incident.SimulationRules.Set(db.JSON(rulesJSON)),
			db.Incident.AvailableActions.Set(db.JSON(actionsJSON)),
			db.Incident.ExpectedSolutions.Set(db.JSON(expectedJSON)),
			db.Incident.EvaluationRubric.Set(db.JSON(rubricJSON)),
			db.Incident.Difficulty.Set(sc.Diff),
			db.Incident.XpReward.Set(sc.XP),
		).Exec(ctx)
	}
}
