package simulation

import (
	"fmt"
	"math"
	"strings"
	"time"
)

// MetricsSnapshot holds deterministic live telemetry at a given simulation tick.
type MetricsSnapshot struct {
	Tick             int               `json:"tick"`
	Timestamp        string            `json:"timestamp"`
	IncomingRPS      float64           `json:"incomingRps"`
	ThroughputRPS    float64           `json:"throughputRps"`
	LatencyMs        float64           `json:"latencyMs"`
	ErrorRatePct     float64           `json:"errorRatePct"`
	DBConnectionsPct float64           `json:"dbConnectionsPct"`
	CacheHitRatioPct float64           `json:"cacheHitRatioPct"`
	CPUPct           float64           `json:"cpuPct"`
	MemoryPct        float64           `json:"memoryPct"`
	QueueDepth       int               `json:"queueDepth"`
	AvailabilityPct  float64           `json:"availabilityPct"`
	ServiceHealth    map[string]string `json:"serviceHealth"` // nodeId -> HEALTHY | DEGRADED | CRITICAL
}

// LogEntry represents an engineering log line emitted during simulation.
type LogEntry struct {
	Tick      int    `json:"tick"`
	Timestamp string `json:"timestamp"`
	Level     string `json:"level"` // INFO, WARN, ERROR, RECOVERY
	Service   string `json:"service"`
	Message   string `json:"message"`
}

// SimulationRules defines scenario-specific deterministic physics & remediation rules.
type SimulationRules struct {
	FaultType          string   `json:"faultType"` // db_overload, cache_failure, gateway_bottleneck, traffic_spike, kafka_lag, replication_lag, regional_outage, network_latency, memory_leak, payment_failure, lock_contention, queue_backlog, cdn_failure, cascading_failure, ddos
	BaseRPS            float64  `json:"baseRps"`
	PeakRPS            float64  `json:"peakRps"`
	EffectiveActions   []string `json:"effectiveActions"`
	ExpectedRootCause  string   `json:"expectedRootCause"`
	RootCauseKeywords  []string `json:"rootCauseKeywords"`
	TargetComponent    string   `json:"targetComponent"`
}

// EvaluationOutput is generated at the end of a simulation session.
type EvaluationOutput struct {
	RootCauseScore           int      `json:"rootCauseScore"`
	SolutionCorrectnessScore int      `json:"solutionCorrectnessScore"`
	RecoveryTimeSeconds      int      `json:"recoveryTimeSeconds"`
	AvailabilityPct          float64  `json:"availabilityPct"`
	PerformanceScore         int      `json:"performanceScore"`
	CostTradeoffScore        int      `json:"costTradeoffScore"`
	OverallScore             int      `json:"overallScore"`
	Summary                  string   `json:"summary"`
	Strengths                []string `json:"strengths"`
	Improvements             []string `json:"improvements"`
}

func clamp(v, minV, maxV float64) float64 {
	if v < minV {
		return minV
	}
	if v > maxV {
		return maxV
	}
	return math.Round(v*100) / 100
}

func hasAction(actions []string, target string) bool {
	for _, a := range actions {
		if a == target {
			return true
		}
	}
	return false
}

// ComputeNextTick deterministically advances telemetry based on fault type, tick, and applied actions.
func ComputeNextTick(rules SimulationRules, prev MetricsSnapshot, appliedActions []string, actionJustApplied string) (MetricsSnapshot, []LogEntry) {
	tick := prev.Tick + 1
	now := time.Now().UTC().Format("15:04:05")
	logs := make([]LogEntry, 0)

	// Measure mitigation progress from effective actions
	matchedEffective := 0
	for _, eff := range rules.EffectiveActions {
		if hasAction(appliedActions, eff) {
			matchedEffective++
		}
	}
	mitigationRatio := 0.0
	if len(rules.EffectiveActions) > 0 {
		mitigationRatio = float64(matchedEffective) / float64(len(rules.EffectiveActions))
	}
	extraActions := len(appliedActions) - matchedEffective
	if extraActions < 0 {
		extraActions = 0
	}

	// Deterministic wave around Base/Peak RPS
	baseRPS := rules.BaseRPS
	if baseRPS <= 0 {
		baseRPS = 4500
	}
	peakRPS := rules.PeakRPS
	if peakRPS <= 0 {
		peakRPS = 12000
	}

	incomingRPS := baseRPS + (peakRPS-baseRPS)*math.Min(1.0, float64(tick)*0.12)
	if rules.FaultType == "ddos" || rules.FaultType == "traffic_spike" {
		incomingRPS = peakRPS * (0.85 + 0.15*math.Sin(float64(tick)))
	}

	// Default degraded state scales down as mitigationRatio approaches 1.0
	stress := 1.0 - (mitigationRatio * 0.92)
	if stress < 0.05 {
		stress = 0.05
	}

	latency := 42.0 + stress*780.0
	errorRate := clamp(stress*34.0, 0.05, 85.0)
	dbConn := clamp(35.0+stress*63.0, 12.0, 99.5)
	cacheHit := clamp(92.0-stress*55.0, 5.0, 98.5)
	cpu := clamp(28.0+stress*68.0, 15.0, 99.0)
	mem := clamp(38.0+stress*56.0, 20.0, 98.0)
	queueDepth := int(math.Max(0, math.Round(stress*18500)))

	switch rules.FaultType {
	case "db_overload", "replication_lag", "lock_contention":
		dbConn = clamp(42.0+stress*57.5, 18.0, 100.0)
		latency = 38.0 + stress*1250.0
		if hasAction(appliedActions, "introduce_cache") || hasAction(appliedActions, "warm_cache") {
			dbConn = clamp(dbConn-26.0, 18.0, 100.0)
			cacheHit = clamp(cacheHit+28.0, 15.0, 97.5)
		}
		if hasAction(appliedActions, "add_read_replica") || hasAction(appliedActions, "increase_pool") {
			dbConn = clamp(dbConn-24.0, 15.0, 100.0)
		}
	case "cache_failure", "cdn_failure":
		cacheHit = clamp(94.0*(1.0-stress), 0.0, 98.0)
		dbConn = clamp(45.0+stress*53.0, 20.0, 99.0)
		if hasAction(appliedActions, "enable_redis_cluster") || hasAction(appliedActions, "warm_cache") || hasAction(appliedActions, "failover_cdn") {
			cacheHit = clamp(cacheHit+48.0, 40.0, 96.5)
			dbConn = clamp(dbConn-30.0, 20.0, 95.0)
		}
	case "kafka_lag", "queue_backlog":
		queueDepth = int(math.Max(50, math.Round(stress*64000)))
		if hasAction(appliedActions, "scale_consumers") || hasAction(appliedActions, "enable_dlq") {
			queueDepth = int(math.Round(float64(queueDepth) * 0.22))
		}
	case "memory_leak":
		mem = clamp(45.0+stress*54.0, 30.0, 99.2)
		if hasAction(appliedActions, "restart_service") || hasAction(appliedActions, "tune_gc_memory") {
			mem = clamp(mem-38.0, 28.0, 88.0)
		}
	case "ddos":
		if hasAction(appliedActions, "enable_rate_limiter") || hasAction(appliedActions, "enable_waf_shield") {
			errorRate = clamp(errorRate*0.18, 0.1, 15.0)
			cpu = clamp(cpu-32.0, 20.0, 85.0)
		}
	}

	if mitigationRatio >= 1.0 {
		errorRate = clamp(0.12, 0.0, 1.0)
		latency = clamp(34.0+float64(tick%5)*2.1, 20.0, 65.0)
		dbConn = clamp(36.0, 15.0, 55.0)
		cpu = clamp(34.0, 15.0, 60.0)
		mem = clamp(46.0, 20.0, 68.0)
		queueDepth = 45
	}

	throughput := clamp(incomingRPS*(1.0-errorRate/100.0), 0, incomingRPS)
	availability := clamp(100.0-errorRate, 0.0, 100.0)

	health := map[string]string{
		"gateway": "HEALTHY",
		"app":     "HEALTHY",
		"cache":   "HEALTHY",
		"db":      "HEALTHY",
		"queue":   "HEALTHY",
	}
	if errorRate > 15 || cpu > 85 {
		health["app"] = "CRITICAL"
	} else if errorRate > 3 || cpu > 70 {
		health["app"] = "DEGRADED"
	}
	if dbConn > 88 {
		health["db"] = "CRITICAL"
	} else if dbConn > 70 {
		health["db"] = "DEGRADED"
	}
	if cacheHit < 35 && (rules.FaultType == "cache_failure" || rules.FaultType == "db_overload") {
		health["cache"] = "CRITICAL"
	} else if cacheHit < 65 {
		health["cache"] = "DEGRADED"
	}
	if queueDepth > 25000 {
		health["queue"] = "CRITICAL"
	} else if queueDepth > 5000 {
		health["queue"] = "DEGRADED"
	}
	if (rules.FaultType == "gateway_bottleneck" || rules.FaultType == "ddos" || rules.FaultType == "regional_outage") && mitigationRatio < 0.5 {
		health["gateway"] = "CRITICAL"
	}

	// Emit diagnostic logs
	if actionJustApplied != "" {
		logs = append(logs, LogEntry{
			Tick: tick, Timestamp: now, Level: "RECOVERY", Service: "control-plane",
			Message: fmt.Sprintf("Applied remediation action '%s'. Mitigation progress: %.0f%%.", actionJustApplied, mitigationRatio*100),
		})
	}
	if dbConn > 85 {
		logs = append(logs, LogEntry{
			Tick: tick, Timestamp: now, Level: "ERROR", Service: "postgresql-primary",
			Message: fmt.Sprintf("Connection pool saturation at %.1f%%; queries queuing for pool slots (p95=%.0fms).", dbConn, latency),
		})
	}
	if errorRate > 12 {
		logs = append(logs, LogEntry{
			Tick: tick, Timestamp: now, Level: "ERROR", Service: "api-gateway",
			Message: fmt.Sprintf("Upstream 5xx error spike detected: %.2f%% failed requests out of %.0f RPS.", errorRate, incomingRPS),
		})
	} else if mitigationRatio >= 1.0 {
		logs = append(logs, LogEntry{
			Tick: tick, Timestamp: now, Level: "INFO", Service: "sre-monitor",
			Message: fmt.Sprintf("SLO restored: availability %.2f%%, p95 latency %.1fms, error rate %.2f%%.", availability, latency, errorRate),
		})
	} else if tick%2 == 1 {
		logs = append(logs, LogEntry{
			Tick: tick, Timestamp: now, Level: "WARN", Service: rules.TargetComponent,
			Message: fmt.Sprintf("Telemetry check: CPU=%.1f%% Mem=%.1f%% CacheHit=%.1f%% QueueDepth=%d.", cpu, mem, cacheHit, queueDepth),
		})
	}

	// Penalize unnecessary noisy actions slightly in log
	if extraActions > 2 && actionJustApplied != "" {
		logs = append(logs, LogEntry{
			Tick: tick, Timestamp: now, Level: "WARN", Service: "finops-guard",
			Message: "Multiple unrequired infrastructure changes detected; operational cost overhead increasing.",
		})
	}

	return MetricsSnapshot{
		Tick:             tick,
		Timestamp:        now,
		IncomingRPS:      clamp(incomingRPS, 0, 1000000),
		ThroughputRPS:    throughput,
		LatencyMs:        clamp(latency, 1, 30000),
		ErrorRatePct:     errorRate,
		DBConnectionsPct: dbConn,
		CacheHitRatioPct: cacheHit,
		CPUPct:           cpu,
		MemoryPct:        mem,
		QueueDepth:       queueDepth,
		AvailabilityPct:  availability,
		ServiceHealth:    health,
	}, logs
}

// EvaluateSession produces an objective post-incident report from telemetry history and user choices.
func EvaluateSession(rules SimulationRules, appliedActions []string, history []MetricsSnapshot, rootCauseGuess string, elapsedSeconds int) EvaluationOutput {
	matched := 0
	for _, eff := range rules.EffectiveActions {
		if hasAction(appliedActions, eff) {
			matched++
		}
	}
	solutionScore := 25
	if len(rules.EffectiveActions) > 0 {
		solutionScore = int(math.Round((float64(matched) / float64(len(rules.EffectiveActions))) * 100.0))
	}

	// Root cause evaluation
	guessLower := strings.ToLower(strings.TrimSpace(rootCauseGuess))
	keywordHits := 0
	for _, kw := range rules.RootCauseKeywords {
		if strings.Contains(guessLower, strings.ToLower(kw)) {
			keywordHits++
		}
	}
	rootCauseScore := 30
	if len(rules.RootCauseKeywords) > 0 && guessLower != "" {
		rootCauseScore = 40 + int(math.Round((float64(keywordHits)/float64(len(rules.RootCauseKeywords)))*60.0))
	}
	if rootCauseScore > 100 {
		rootCauseScore = 100
	}

	// Average availability and final latency
	avgAvail := 90.0
	finalLatency := 500.0
	if len(history) > 0 {
		sum := 0.0
		for _, h := range history {
			sum += h.AvailabilityPct
		}
		avgAvail = clamp(sum/float64(len(history)), 0, 100)
		finalLatency = history[len(history)-1].LatencyMs
	}

	perfScore := 100 - int(math.Min(80, finalLatency/12.0))
	if perfScore < 20 {
		perfScore = 20
	}

	// Cost trade-off penalizes unnecessary actions
	unneeded := len(appliedActions) - matched
	if unneeded < 0 {
		unneeded = 0
	}
	costScore := 95 - unneeded*12
	if costScore < 35 {
		costScore = 35
	}

	overall := int(math.Round(
		float64(rootCauseScore)*0.25 +
			float64(solutionScore)*0.35 +
			float64(perfScore)*0.25 +
			float64(costScore)*0.15,
	))

	strengths := make([]string, 0)
	improvements := make([]string, 0)

	if solutionScore >= 80 {
		strengths = append(strengths, "Applied targeted remediation actions that neutralized the primary bottleneck.")
	} else {
		improvements = append(improvements, fmt.Sprintf("Expected remediation steps included: %s.", strings.Join(rules.EffectiveActions, ", ")))
	}
	if rootCauseScore >= 75 {
		strengths = append(strengths, "Accurately diagnosed the underlying failure mechanism from logs and metrics.")
	} else {
		improvements = append(improvements, fmt.Sprintf("Root cause detail to emphasize: %s.", rules.ExpectedRootCause))
	}
	if unneeded == 0 && len(appliedActions) > 0 {
		strengths = append(strengths, "Minimal infrastructure waste — avoided unnecessary over-provisioning.")
	} else if unneeded > 1 {
		improvements = append(improvements, "Avoid applying shotgun fixes; isolate the bottleneck first to control cloud cost.")
	}

	summary := fmt.Sprintf("Incident resolved in %ds with %.2f%% average availability and overall score %d/100.", elapsedSeconds, avgAvail, overall)

	return EvaluationOutput{
		RootCauseScore:           rootCauseScore,
		SolutionCorrectnessScore: solutionScore,
		RecoveryTimeSeconds:      elapsedSeconds,
		AvailabilityPct:          avgAvail,
		PerformanceScore:         perfScore,
		CostTradeoffScore:        costScore,
		OverallScore:             overall,
		Summary:                  summary,
		Strengths:                strengths,
		Improvements:             improvements,
	}
}
