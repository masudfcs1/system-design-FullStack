package studio

import "testing"

func TestValidateArchitecture_DetectsDirectClientToDB(t *testing.T) {
	nodes := []CanvasNode{
		{ID: "n1", Type: "systemNode", Position: map[string]float64{"x": 0, "y": 0}, Data: map[string]interface{}{"componentType": "client", "label": "Client"}},
		{ID: "n2", Type: "systemNode", Position: map[string]float64{"x": 200, "y": 0}, Data: map[string]interface{}{"componentType": "postgresql", "label": "PostgreSQL"}},
	}
	edges := []CanvasEdge{
		{ID: "e1", Source: "n1", Target: "n2"},
	}
	report := ValidateArchitecture(nodes, edges, "HLD")
	if report.Score >= 80 {
		t.Fatalf("expected lower score due to direct client->db connection and SPOF, got %d", report.Score)
	}
	foundDirect := false
	for _, f := range report.Findings {
		if f.Category == "SECURITY" && f.Severity == "error" {
			foundDirect = true
		}
	}
	if !foundDirect {
		t.Fatal("expected SECURITY error finding for direct Client -> PostgreSQL edge")
	}
}

func TestValidateArchitecture_HealthyDesign(t *testing.T) {
	nodes := []CanvasNode{
		{ID: "c1", Type: "systemNode", Data: map[string]interface{}{"componentType": "client", "label": "Client"}},
		{ID: "lb", Type: "systemNode", Data: map[string]interface{}{"componentType": "api-gateway", "label": "API Gateway"}},
		{ID: "app", Type: "systemNode", Data: map[string]interface{}{"componentType": "app-server", "label": "App Server", "config": map[string]interface{}{"replicas": 3}}},
		{ID: "cache", Type: "systemNode", Data: map[string]interface{}{"componentType": "redis", "label": "Redis"}},
		{ID: "db", Type: "systemNode", Data: map[string]interface{}{"componentType": "postgresql", "label": "PostgreSQL", "config": map[string]interface{}{"replication": true}}},
		{ID: "mq", Type: "systemNode", Data: map[string]interface{}{"componentType": "kafka", "label": "Kafka"}},
		{ID: "obs", Type: "systemNode", Data: map[string]interface{}{"componentType": "prometheus", "label": "Prometheus"}},
	}
	edges := []CanvasEdge{
		{ID: "e1", Source: "c1", Target: "lb"},
		{ID: "e2", Source: "lb", Target: "app"},
		{ID: "e3", Source: "app", Target: "cache"},
		{ID: "e4", Source: "app", Target: "db"},
		{ID: "e5", Source: "app", Target: "mq"},
		{ID: "e6", Source: "app", Target: "obs"},
	}
	report := ValidateArchitecture(nodes, edges, "HLD")
	if report.Score < 90 {
		t.Fatalf("expected healthy score >= 90, got %d (findings: %+v)", report.Score, report.Findings)
	}
}
