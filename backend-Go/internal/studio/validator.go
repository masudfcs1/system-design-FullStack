package studio

import (
	"fmt"
	"strings"
)

// CanvasNode represents a React Flow node in an architecture diagram.
type CanvasNode struct {
	ID       string                 `json:"id"`
	Type     string                 `json:"type"`
	Position map[string]float64     `json:"position"`
	Data     map[string]interface{} `json:"data"`
	ParentID string                 `json:"parentId,omitempty"`
}

// CanvasEdge represents a React Flow directional edge in an architecture diagram.
type CanvasEdge struct {
	ID     string                 `json:"id"`
	Source string                 `json:"source"`
	Target string                 `json:"target"`
	Label  string                 `json:"label,omitempty"`
	Data   map[string]interface{} `json:"data,omitempty"`
}

// ValidationFinding represents a single architecture diagnostic item.
type ValidationFinding struct {
	ID             string `json:"id"`
	Severity       string `json:"severity"` // "error", "warning", "info"
	Category       string `json:"category"` // "SPOF", "SCALABILITY", "SECURITY", "OBSERVABILITY", "PATTERN", "COMPLEXITY"
	NodeID         string `json:"nodeId,omitempty"`
	Title          string `json:"title"`
	Message        string `json:"message"`
	Recommendation string `json:"recommendation"`
}

// ValidationReport summarizes deterministic architectural analysis.
type ValidationReport struct {
	Score            int                 `json:"score"`
	PassedChecks     int                 `json:"passedChecks"`
	TotalChecks      int                 `json:"totalChecks"`
	Status           string              `json:"status"` // "HEALTHY", "NEEDS_IMPROVEMENT", "CRITICAL_ISSUES"
	Summary          string              `json:"summary"`
	Findings         []ValidationFinding `json:"findings"`
	Strengths        []string            `json:"strengths"`
	ComponentCounts  map[string]int      `json:"componentCounts"`
	DetectedPatterns []string            `json:"detectedPatterns"`
}

func getNodeComponentType(n CanvasNode) string {
	if n.Data != nil {
		if ct, ok := n.Data["componentType"].(string); ok && ct != "" {
			return strings.ToLower(ct)
		}
		if lbl, ok := n.Data["label"].(string); ok && lbl != "" {
			return strings.ToLower(lbl)
		}
	}
	return strings.ToLower(n.Type)
}

func getNodeConfigInt(n CanvasNode, key string, fallback int) int {
	if n.Data == nil {
		return fallback
	}
	if cfg, ok := n.Data["config"].(map[string]interface{}); ok {
		if v, ok := cfg[key].(float64); ok {
			return int(v)
		}
		if v, ok := cfg[key].(int); ok {
			return v
		}
	}
	return fallback
}

func getNodeConfigBool(n CanvasNode, key string) bool {
	if n.Data == nil {
		return false
	}
	if cfg, ok := n.Data["config"].(map[string]interface{}); ok {
		if v, ok := cfg[key].(bool); ok {
			return v
		}
	}
	return false
}

func getNodeConfigString(n CanvasNode, key string) string {
	if n.Data == nil {
		return ""
	}
	if cfg, ok := n.Data["config"].(map[string]interface{}); ok {
		if v, ok := cfg[key].(string); ok {
			return strings.TrimSpace(v)
		}
	}
	return ""
}

func isDatabaseNodeReplicated(n CanvasNode, ct string) bool {
	if strings.Contains(ct, "cassandra") || strings.Contains(ct, "dynamo") {
		return true
	}
	if getNodeConfigBool(n, "replication") || getNodeConfigBool(n, "sharded") || getNodeConfigBool(n, "globalTables") {
		return true
	}
	if getNodeConfigInt(n, "replicas", 1) > 1 || getNodeConfigInt(n, "readReplicas", 0) > 0 || getNodeConfigInt(n, "replicaSetSize", 1) > 1 {
		return true
	}
	sharding := strings.ToLower(getNodeConfigString(n, "sharding"))
	if sharding != "" && sharding != "none" {
		return true
	}
	engine := strings.ToLower(getNodeConfigString(n, "engine"))
	return strings.Contains(engine, "sharded")
}
// ValidateArchitecture performs deterministic rule-based analysis on an HLD or LLD diagram.
func ValidateArchitecture(nodes []CanvasNode, edges []CanvasEdge, kind string) ValidationReport {
	if strings.ToUpper(kind) == "LLD" {
		return validateLLDArchitecture(nodes, edges)
	}

	findings := make([]ValidationFinding, 0)
	strengths := make([]string, 0)
	counts := make(map[string]int)
	patterns := make([]string, 0)

	nodeByID := make(map[string]CanvasNode, len(nodes))
	nodeTypeByID := make(map[string]string, len(nodes))
	degree := make(map[string]int, len(nodes))

	hasClient := false
	hasLBOrGateway := false
	hasCompute := false
	hasReplicatedCompute := false
	hasDB := false
	hasReplicatedDB := false
	hasCache := false
	hasQueue := false
	hasObservability := false
	hasAuth := false
	hasCDN := false

	var dbNodes []CanvasNode
	var computeNodes []CanvasNode

	for _, n := range nodes {
		if n.Type == "annotation" || n.Type == "group" {
			continue
		}
		nodeByID[n.ID] = n
		ct := getNodeComponentType(n)
		nodeTypeByID[n.ID] = ct
		counts[ct]++

		switch {
		case strings.Contains(ct, "client") || strings.Contains(ct, "browser") || strings.Contains(ct, "mobile"):
			hasClient = true
		case strings.Contains(ct, "cdn"):
			hasCDN = true
		case strings.Contains(ct, "load-balancer") || strings.Contains(ct, "load balancer") || strings.Contains(ct, "api-gateway") || strings.Contains(ct, "api gateway") || strings.Contains(ct, "reverse-proxy"):
			hasLBOrGateway = true
		case strings.Contains(ct, "server") || strings.Contains(ct, "microservice") || strings.Contains(ct, "monolith") || strings.Contains(ct, "kubernetes"):
			hasCompute = true
			computeNodes = append(computeNodes, n)
			if getNodeConfigInt(n, "replicas", 1) > 1 || strings.Contains(ct, "kubernetes") || strings.Contains(ct, "microservice") {
				hasReplicatedCompute = true
			}
		case strings.Contains(ct, "postgres") || strings.Contains(ct, "mysql") || strings.Contains(ct, "mongo") || strings.Contains(ct, "cassandra") || strings.Contains(ct, "dynamo") || strings.Contains(ct, "elastic") || strings.Contains(ct, "database"):
			hasDB = true
			dbNodes = append(dbNodes, n)
			if isDatabaseNodeReplicated(n, ct) {
				hasReplicatedDB = true
			}
		case strings.Contains(ct, "redis") || strings.Contains(ct, "cache") || strings.Contains(ct, "memcached"):
			hasCache = true
		case strings.Contains(ct, "kafka") || strings.Contains(ct, "rabbit") || strings.Contains(ct, "sqs") || strings.Contains(ct, "pub") || strings.Contains(ct, "event"):
			hasQueue = true
		case strings.Contains(ct, "prometheus") || strings.Contains(ct, "grafana") || strings.Contains(ct, "otel") || strings.Contains(ct, "opentelemetry") || strings.Contains(ct, "logging") || strings.Contains(ct, "monitoring"):
			hasObservability = true
		case strings.Contains(ct, "auth"):
			hasAuth = true
		}
	}

	if len(computeNodes) > 1 {
		hasReplicatedCompute = true
	}
	if len(dbNodes) > 1 {
		hasReplicatedDB = true
	}

	// Track edges and detect direct Client -> Database anti-pattern
	for _, e := range edges {
		degree[e.Source]++
		degree[e.Target]++

		srcType := nodeTypeByID[e.Source]
		dstType := nodeTypeByID[e.Target]
		if (strings.Contains(srcType, "client") || strings.Contains(srcType, "browser")) &&
			(strings.Contains(dstType, "postgres") || strings.Contains(dstType, "mysql") || strings.Contains(dstType, "mongo") || strings.Contains(dstType, "redis") || strings.Contains(dstType, "dynamo")) {
			findings = append(findings, ValidationFinding{
				ID:             fmt.Sprintf("pattern-direct-db-%s", e.ID),
				Severity:       "error",
				Category:       "SECURITY",
				NodeID:         e.Target,
				Title:          "Direct Client-to-Database Connection",
				Message:        "Clients should never connect directly to backend databases or caches.",
				Recommendation: "Route client traffic through an API Gateway / Load Balancer and Application Server tier.",
			})
		}
	}

	totalChecks := 8
	passedChecks := 0

	if len(nodeByID) == 0 {
		return ValidationReport{
			Score:           0,
			PassedChecks:    0,
			TotalChecks:     totalChecks,
			Status:          "CRITICAL_ISSUES",
			Summary:         "Canvas is empty. Drag components from the library to begin designing.",
			Findings:        []ValidationFinding{{ID: "empty", Severity: "warning", Category: "COMPLEXITY", Title: "Empty Architecture", Message: "No architecture components placed on the canvas yet.", Recommendation: "Start with Client, Load Balancer, Application Server, and a Database."}},
			Strengths:       []string{},
			ComponentCounts: counts,
		}
	}

	// Check 1: Entry / Load Balancing
	if hasLBOrGateway {
		passedChecks++
		strengths = append(strengths, "Traffic enters through a dedicated Load Balancer or API Gateway.")
		patterns = append(patterns, "Edge Gateway / Load Balancing")
	} else if hasCompute {
		findings = append(findings, ValidationFinding{
			ID:             "missing-lb",
			Severity:       "warning",
			Category:       "SCALABILITY",
			Title:          "Missing Load Balancer / API Gateway",
			Message:        "No Load Balancer or API Gateway detected in front of application servers.",
			Recommendation: "Add a Load Balancer or API Gateway to distribute traffic, terminate TLS, and enforce rate limits.",
		})
	}

	// Check 2: Compute Redundancy (SPOF)
	if hasReplicatedCompute {
		passedChecks++
		strengths = append(strengths, "Compute tier supports horizontal scaling without a single node bottleneck.")
	} else if hasCompute {
		targetID := ""
		if len(computeNodes) > 0 {
			targetID = computeNodes[0].ID
		}
		findings = append(findings, ValidationFinding{
			ID:             "spof-compute",
			Severity:       "warning",
			Category:       "SPOF",
			NodeID:         targetID,
			Title:          "Single Point of Failure in Compute Tier",
			Message:        "Only 1 application server replica is configured.",
			Recommendation: "Increase replicas >= 2 in the inspector or deploy behind Kubernetes / Auto-Scaling group.",
		})
	}

	// Check 3: Database Persistence & Redundancy
	if hasDB && hasReplicatedDB {
		passedChecks++
		strengths = append(strengths, "Database tier includes replication or multi-node distributed storage.")
		patterns = append(patterns, "High-Availability Persistence")
	} else if hasDB {
		targetID := ""
		if len(dbNodes) > 0 {
			targetID = dbNodes[0].ID
		}
		findings = append(findings, ValidationFinding{
			ID:             "spof-db",
			Severity:       "error",
			Category:       "SPOF",
			NodeID:         targetID,
			Title:          "Database Single Point of Failure",
			Message:        "Primary database has no replication or read replicas configured.",
			Recommendation: "Enable Primary-Replica replication in component properties or add a standby/read replica.",
		})
	}

	// Check 4: Caching Layer
	if hasCache {
		passedChecks++
		strengths = append(strengths, "In-memory caching layer reduces database read pressure and tail latency.")
		patterns = append(patterns, "Read-Through / Look-Aside Cache")
	} else if hasDB {
		findings = append(findings, ValidationFinding{
			ID:             "missing-cache",
			Severity:       "warning",
			Category:       "SCALABILITY",
			Title:          "No Caching Tier Detected",
			Message:        "Read-heavy workloads will hit the database directly on every request.",
			Recommendation: "Introduce Redis or a CDN cache to absorb hot reads and protect database connections.",
		})
	}

	// Check 5: Async Messaging / Decoupling
	if hasQueue {
		passedChecks++
		strengths = append(strengths, "Asynchronous messaging decouples bursty writes and background jobs.")
		patterns = append(patterns, "Event-Driven / Async Decoupling")
	} else if len(nodeByID) >= 4 {
		findings = append(findings, ValidationFinding{
			ID:             "missing-async",
			Severity:       "info",
			Category:       "PATTERN",
			Title:          "Consider Async Queue for Heavy Workloads",
			Message:        "All inter-service communication appears synchronous.",
			Recommendation: "Use Kafka, RabbitMQ, or SQS for notifications, analytics, or retryable background tasks.",
		})
	}

	// Check 6: Security / Auth
	if hasAuth || hasLBOrGateway {
		passedChecks++
		if hasAuth {
			strengths = append(strengths, "Dedicated Authentication Service enforces centralized identity & JWT verification.")
		}
	} else {
		findings = append(findings, ValidationFinding{
			ID:             "missing-auth",
			Severity:       "warning",
			Category:       "SECURITY",
			Title:          "No Authentication Boundary",
			Message:        "No Authentication Service or API Gateway security layer is modeled.",
			Recommendation: "Add an Authentication Service or API Gateway with rate limiting and token verification.",
		})
	}

	// Check 7: Observability
	if hasObservability {
		passedChecks++
		strengths = append(strengths, "Observability stack (metrics, logs, traces) enables rapid incident detection.")
		patterns = append(patterns, "Full-Stack Observability")
	} else {
		findings = append(findings, ValidationFinding{
			ID:             "missing-observability",
			Severity:       "info",
			Category:       "OBSERVABILITY",
			Title:          "Missing Observability Stack",
			Message:        "No Prometheus, Grafana, OpenTelemetry, or Logging component detected.",
			Recommendation: "Add Prometheus/Grafana or OpenTelemetry to monitor latency, error rates, and saturation.",
		})
	}

	// Check 8: Connectivity (no orphan nodes)
	orphans := 0
	for id := range nodeByID {
		if degree[id] == 0 && len(nodeByID) > 1 {
			orphans++
			findings = append(findings, ValidationFinding{
				ID:             fmt.Sprintf("orphan-%s", id),
				Severity:       "warning",
				Category:       "PATTERN",
				NodeID:         id,
				Title:          "Disconnected Component",
				Message:        "This component has no incoming or outgoing data-flow edges.",
				Recommendation: "Connect this component to show request, data, or telemetry flow, or remove it.",
			})
		}
	}
	if orphans == 0 && len(edges) > 0 {
		passedChecks++
	}

	if hasCDN {
		patterns = append(patterns, "Edge CDN Acceleration")
		strengths = append(strengths, "CDN offloads static assets and edge caching closer to global users.")
	}
	if hasClient && len(edges) > 0 {
		patterns = append(patterns, "End-to-End Request Flow")
	}

	// Score calculation
	score := (passedChecks * 100) / totalChecks
	for _, f := range findings {
		if f.Severity == "error" {
			score -= 12
		}
	}
	if score < 15 && len(nodeByID) > 0 {
		score = 15
	}
	if score > 100 {
		score = 100
	}

	status := "HEALTHY"
	if score < 55 {
		status = "CRITICAL_ISSUES"
	} else if score < 80 {
		status = "NEEDS_IMPROVEMENT"
	}

	summary := fmt.Sprintf("Architecture passed %d/%d core reliability & scalability checks (score: %d/100).", passedChecks, totalChecks, score)

	return ValidationReport{
		Score:            score,
		PassedChecks:     passedChecks,
		TotalChecks:      totalChecks,
		Status:           status,
		Summary:          summary,
		Findings:         findings,
		Strengths:        strengths,
		ComponentCounts:  counts,
		DetectedPatterns: patterns,
	}
}

func validateLLDArchitecture(nodes []CanvasNode, edges []CanvasEdge) ValidationReport {
	findings := make([]ValidationFinding, 0)
	strengths := make([]string, 0)
	counts := make(map[string]int)
	patterns := make([]string, 0)

	classes := 0
	interfaces := 0
	orphans := 0
	degree := make(map[string]int)
	for _, e := range edges {
		degree[e.Source]++
		degree[e.Target]++
	}

	entityCount := 0
	for _, n := range nodes {
		if n.Type == "annotation" || n.Type == "group" {
			continue
		}
		entityCount++
	}

	for _, n := range nodes {
		if n.Type == "annotation" || n.Type == "group" {
			continue
		}
		ct := getNodeComponentType(n)
		stereotype := strings.ToLower(getNodeConfigString(n, "stereotype"))
		counts[ct]++
		if strings.Contains(ct, "interface") || strings.Contains(ct, "abstract") || stereotype == "interface" || stereotype == "abstract" {
			interfaces++
		} else {
			classes++
		}
		if degree[n.ID] == 0 && entityCount > 1 {
			orphans++
			findings = append(findings, ValidationFinding{
				ID:             fmt.Sprintf("lld-orphan-%s", n.ID),
				Severity:       "warning",
				Category:       "PATTERN",
				NodeID:         n.ID,
				Title:          "Unconnected Class/Entity",
				Message:        "Class has no inheritance, composition, or association relationship.",
				Recommendation: "Connect classes using Inheritance, Composition, Aggregation, or Dependency edges.",
			})
		}
	}

	totalChecks := 4
	passed := 0
	if classes >= 2 {
		passed++
		strengths = append(strengths, "Domain responsibilities are separated across multiple classes.")
	} else {
		findings = append(findings, ValidationFinding{
			ID:             "lld-srp",
			Severity:       "warning",
			Category:       "PATTERN",
			Title:          "Insufficient Domain Decomposition",
			Message:        "Only 1 class modeled; risks violating Single Responsibility Principle.",
			Recommendation: "Extract services, repositories, or strategy classes.",
		})
	}
	if interfaces >= 1 {
		passed++
		strengths = append(strengths, "Uses interfaces/abstractions supporting Dependency Inversion & Open/Closed principles.")
		patterns = append(patterns, "Dependency Inversion / Polymorphism")
	} else {
		findings = append(findings, ValidationFinding{
			ID:             "lld-dip",
			Severity:       "info",
			Category:       "PATTERN",
			Title:          "No Interface / Abstract Base Class",
			Message:        "Concrete classes depend directly on concrete implementations.",
			Recommendation: "Introduce an Interface or Abstract Class to decouple strategies or persistence.",
		})
	}
	if len(edges) > 0 {
		passed++
	}
	if orphans == 0 && entityCount > 0 {
		passed++
	}

	score := (passed * 100) / totalChecks
	status := "HEALTHY"
	if score < 50 {
		status = "CRITICAL_ISSUES"
	} else if score < 75 {
		status = "NEEDS_IMPROVEMENT"
	}
	return ValidationReport{
		Score:            score,
		PassedChecks:     passed,
		TotalChecks:      totalChecks,
		Status:           status,
		Summary:          fmt.Sprintf("LLD class model passed %d/%d SOLID & structural checks (score: %d/100).", passed, totalChecks, score),
		Findings:         findings,
		Strengths:        strengths,
		ComponentCounts:  counts,
		DetectedPatterns: patterns,
	}
}
