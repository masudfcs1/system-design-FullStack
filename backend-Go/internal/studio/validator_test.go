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

func TestValidateArchitecture_ReadReplicasAndShardingSatisfyDBRedundancy(t *testing.T) {
	nodes := []CanvasNode{
		{ID: "gw", Type: "systemNode", Data: map[string]interface{}{"componentType": "api-gateway", "label": "Gateway"}},
		{ID: "app", Type: "systemNode", Data: map[string]interface{}{"componentType": "app-server", "label": "App", "config": map[string]interface{}{"replicas": 2}}},
		{ID: "db", Type: "systemNode", Data: map[string]interface{}{"componentType": "postgresql", "label": "Postgres", "config": map[string]interface{}{"replication": false, "readReplicas": 2, "sharding": "None"}}},
	}
	edges := []CanvasEdge{
		{ID: "e1", Source: "gw", Target: "app"},
		{ID: "e2", Source: "app", Target: "db"},
	}
	report := ValidateArchitecture(nodes, edges, "HLD")
	for _, f := range report.Findings {
		if f.ID == "spof-db" {
			t.Fatalf("did not expect spof-db when readReplicas=2, got finding: %+v", f)
		}
	}
}

func TestValidateLLDArchitecture_IgnoresGroupsAndHonorsStereotype(t *testing.T) {
	nodes := []CanvasNode{
		{ID: "grp", Type: "group", Data: map[string]interface{}{"label": "Payment Bounded Context"}},
		{ID: "note", Type: "annotation", Data: map[string]interface{}{"label": "Note"}},
		{ID: "iface", Type: "umlNode", Data: map[string]interface{}{"componentType": "uml-class", "label": "PaymentStrategy", "config": map[string]interface{}{"stereotype": "interface"}}},
		{ID: "implA", Type: "umlNode", Data: map[string]interface{}{"componentType": "uml-class", "label": "StripeStrategy"}},
		{ID: "implB", Type: "umlNode", Data: map[string]interface{}{"componentType": "uml-class", "label": "AdyenStrategy"}},
	}
	edges := []CanvasEdge{
		{ID: "e1", Source: "implA", Target: "iface", Label: "Implements"},
		{ID: "e2", Source: "implB", Target: "iface", Label: "Implements"},
	}
	report := ValidateArchitecture(nodes, edges, "LLD")
	if report.Score != 100 {
		t.Fatalf("expected LLD score 100 with group+annotation ignored and stereotype=interface recognized, got %d (findings: %+v)", report.Score, report.Findings)
	}
}

func TestComponentLibrary_SchemaIntegrity(t *testing.T) {
	lib := GetComponentLibrary()
	if len(lib) < 30 {
		t.Fatalf("expected at least 30 components in library, got %d", len(lib))
	}
	seen := make(map[string]bool)
	for _, c := range lib {
		if c.ID == "" || c.Name == "" || c.Category == "" {
			t.Fatalf("component has empty required metadata: %+v", c)
		}
		if c.Kind != "HLD" && c.Kind != "LLD" {
			t.Fatalf("component %s has unexpected kind %s", c.ID, c.Kind)
		}
		if seen[c.ID] {
			t.Fatalf("duplicate component ID %s", c.ID)
		}
		seen[c.ID] = true
	}
}
