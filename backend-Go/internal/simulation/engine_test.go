package simulation

import "testing"

func TestSimulationEngine_RespondsToRemediation(t *testing.T) {
	rules := SimulationRules{
		FaultType:         "db_overload",
		BaseRPS:           5000,
		PeakRPS:           12000,
		EffectiveActions:  []string{"introduce_cache", "add_read_replica"},
		ExpectedRootCause: "Database connection pool exhausted due to uncached read spikes",
		RootCauseKeywords: []string{"connection", "cache", "replica"},
		TargetComponent:   "postgresql-primary",
	}

	s1, _ := ComputeNextTick(rules, MetricsSnapshot{Tick: 0}, []string{}, "")
	if s1.DBConnectionsPct < 80 {
		t.Fatalf("expected high DB saturation on overload start, got %.2f", s1.DBConnectionsPct)
	}

	s2, logs := ComputeNextTick(rules, s1, []string{"introduce_cache", "add_read_replica"}, "add_read_replica")
	if s2.ErrorRatePct >= s1.ErrorRatePct {
		t.Fatalf("expected error rate to drop after remediation: before=%.2f after=%.2f", s1.ErrorRatePct, s2.ErrorRatePct)
	}
	if len(logs) == 0 {
		t.Fatal("expected recovery logs to be emitted")
	}

	eval := EvaluateSession(rules, []string{"introduce_cache", "add_read_replica"}, []MetricsSnapshot{s1, s2}, "PostgreSQL connection pool saturated because cache missed and no read replica", 45)
	if eval.OverallScore < 85 {
		t.Fatalf("expected high score >= 85 for accurate fix & root cause, got %d", eval.OverallScore)
	}
}
