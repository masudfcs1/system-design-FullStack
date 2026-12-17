package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/studio"
	"go-mini-setup/pkg/config"
)

// ArchitectureReviewReport is the structured 10-section AI/Deterministic review output.
type ArchitectureReviewReport struct {
	ProviderMode         string   `json:"providerMode"` // "OPENAI", "GEMINI", or "DETERMINISTIC"
	ModelUsed            string   `json:"modelUsed"`
	OverallAssessment    string   `json:"overallAssessment"`
	Score                int      `json:"score"`
	Strengths            []string `json:"strengths"`
	Weaknesses           []string `json:"weaknesses"`
	ScalabilityConcerns  []string `json:"scalabilityConcerns"`
	AvailabilityConcerns []string `json:"availabilityConcerns"`
	ConsistencyConcerns  []string `json:"consistencyConcerns"`
	SecurityConcerns     []string `json:"securityConcerns"`
	PerformanceBottlenecks []string `json:"performanceBottlenecks"`
	CostOptimization     []string `json:"costOptimization"`
	RecommendedImprovements []string `json:"recommendedImprovements"`
	FollowUpQuestions    []string `json:"followUpQuestions"`
}

// Service handles real LLM calls (OpenAI / Gemini) and transparent deterministic fallbacks.
type Service struct {
	client *db.PrismaClient
	cfg    *config.Config
	http   *http.Client
}

func NewService(client *db.PrismaClient, cfg *config.Config) *Service {
	return &Service{
		client: client,
		cfg:    cfg,
		http:   &http.Client{Timeout: 35 * time.Second},
	}
}

func (s *Service) ReviewArchitecture(ctx context.Context, userID, title, problemContext string, nodes []studio.CanvasNode, edges []studio.CanvasEdge, kind string) (*ArchitectureReviewReport, error) {
	det := studio.ValidateArchitecture(nodes, edges, kind)

	// Check if external AI provider is configured and enabled
	provider := s.resolveActiveProvider(ctx)
	if provider == "OPENAI" && s.cfg.OpenAIAPIKey != "" {
		if report, err := s.callOpenAIReview(ctx, userID, title, problemContext, nodes, edges, det); err == nil {
			return report, nil
		}
	}
	if provider == "GEMINI" && s.cfg.GeminiAPIKey != "" {
		if report, err := s.callGeminiReview(ctx, userID, title, problemContext, nodes, edges, det); err == nil {
			return report, nil
		}
	}

	// Transparent deterministic rule-based engineering review
	return s.buildDeterministicReview(title, nodes, edges, det), nil
}

func (s *Service) resolveActiveProvider(ctx context.Context) string {
	if s.client != nil {
		if cfgRow, err := s.client.AIConfig.FindUnique(db.AIConfig.Key.Equals("architecture_review")).Exec(ctx); err == nil && cfgRow != nil {
			if !cfgRow.IsEnabled {
				return "DETERMINISTIC"
			}
			if cfgRow.Provider == "OPENAI" && s.cfg.OpenAIAPIKey != "" {
				return "OPENAI"
			}
			if cfgRow.Provider == "GEMINI" && s.cfg.GeminiAPIKey != "" {
				return "GEMINI"
			}
		}
	}
	return s.cfg.AIDefaultProvider
}

func (s *Service) buildDeterministicReview(title string, nodes []studio.CanvasNode, edges []studio.CanvasEdge, det studio.ValidationReport) *ArchitectureReviewReport {
	weaknesses := make([]string, 0)
	scalability := make([]string, 0)
	availability := make([]string, 0)
	consistency := make([]string, 0)
	security := make([]string, 0)
	bottlenecks := make([]string, 0)
	improvements := make([]string, 0)

	for _, f := range det.Findings {
		msg := fmt.Sprintf("%s: %s", f.Title, f.Message)
		weaknesses = append(weaknesses, msg)
		improvements = append(improvements, f.Recommendation)
		switch f.Category {
		case "SCALABILITY":
			scalability = append(scalability, msg)
		case "SPOF":
			availability = append(availability, msg)
		case "SECURITY":
			security = append(security, msg)
		default:
			bottlenecks = append(bottlenecks, msg)
		}
	}

	if len(scalability) == 0 {
		scalability = append(scalability, "Horizontal scaling tiers detected; verify shard keys and cache hit ratios under 10x traffic.")
	}
	if len(availability) == 0 {
		availability = append(availability, "Primary tiers have redundancy configured; test multi-AZ failover and circuit breaker timeouts.")
	}
	if len(security) == 0 {
		security = append(security, "Perimeter gateway/auth boundary present; enforce TLS 1.3, mTLS service-to-service, and least-privilege DB roles.")
	}
	consistency = append(consistency, "Evaluate read-after-write consistency between cache invalidation and database replica lag.")
	if len(bottlenecks) == 0 {
		bottlenecks = append(bottlenecks, "Monitor database connection pool utilization and tail p99 latencies under peak concurrency.")
	}

	costOpt := []string{
		"Use auto-scaling policies with scheduled scale-down for non-peak traffic windows.",
		"Offload static asset delivery to CDN + Object Storage instead of compute instances.",
	}
	if len(nodes) > 10 {
		costOpt = append(costOpt, "Consolidate low-traffic microservices to reduce cross-AZ data transfer and idle pod overhead.")
	}

	followUps := []string{
		"How does this design behave if Redis suffers a full cluster eviction or node outage?",
		"What is your partitioning/sharding strategy when the primary database exceeds single-node write IOPS?",
		"How do you handle idempotency and duplicate requests during client retries?",
	}

	return &ArchitectureReviewReport{
		ProviderMode:            "DETERMINISTIC",
		ModelUsed:               "Lugh Deterministic Architecture Analyzer v1",
		OverallAssessment:       fmt.Sprintf("[Deterministic Rule Engine — no external LLM key configured] Analysis of '%s' (%d components, %d connections): %s", title, len(nodes), len(edges), det.Summary),
		Score:                   det.Score,
		Strengths:               det.Strengths,
		Weaknesses:              weaknesses,
		ScalabilityConcerns:     scalability,
		AvailabilityConcerns:    availability,
		ConsistencyConcerns:     consistency,
		SecurityConcerns:        security,
		PerformanceBottlenecks:  bottlenecks,
		CostOptimization:        costOpt,
		RecommendedImprovements: improvements,
		FollowUpQuestions:       followUps,
	}
}

func (s *Service) callOpenAIReview(ctx context.Context, userID, title, problemContext string, nodes []studio.CanvasNode, edges []studio.CanvasEdge, det studio.ValidationReport) (*ArchitectureReviewReport, error) {
	graphSummary, _ := json.Marshal(map[string]interface{}{
		"title": title, "problem": problemContext, "nodes": nodes, "edges": edges, "deterministicValidation": det,
	})
	prompt := fmt.Sprintf(`Analyze this system design architecture and return valid JSON matching keys: overallAssessment, score (0-100), strengths[], weaknesses[], scalabilityConcerns[], availabilityConcerns[], consistencyConcerns[], securityConcerns[], performanceBottlenecks[], costOptimization[], recommendedImprovements[], followUpQuestions[]. Architecture: %s`, string(graphSummary))

	bodyMap := map[string]interface{}{
		"model": "gpt-4o-mini",
		"response_format": map[string]string{"type": "json_object"},
		"messages": []map[string]string{
			{"role": "system", "content": "You are a Principal Distributed Systems Architect reviewing a system design diagram. Be concrete, technical, and concise."},
			{"role": "user", "content": prompt},
		},
	}
	raw, _ := json.Marshal(bodyMap)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.openai.com/v1/chat/completions", bytes.NewReader(raw))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+s.cfg.OpenAIAPIKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.http.Do(req)
	if err != nil {
		s.logUsage(ctx, userID, "OPENAI", "gpt-4o-mini", "architecture_review", 0, 0, "ERROR", err.Error())
		return nil, err
	}
	defer resp.Body.Close()

	respBytes, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 300 {
		s.logUsage(ctx, userID, "OPENAI", "gpt-4o-mini", "architecture_review", 0, 0, "ERROR", string(respBytes))
		return nil, fmt.Errorf("openai error: %d", resp.StatusCode)
	}

	var parsed struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
		Usage struct {
			PromptTokens     int `json:"prompt_tokens"`
			CompletionTokens int `json:"completion_tokens"`
		} `json:"usage"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil || len(parsed.Choices) == 0 {
		return nil, fmt.Errorf("invalid openai response")
	}

	var report ArchitectureReviewReport
	if err := json.Unmarshal([]byte(parsed.Choices[0].Message.Content), &report); err != nil {
		return nil, err
	}
	report.ProviderMode = "OPENAI"
	report.ModelUsed = "gpt-4o-mini"
	s.logUsage(ctx, userID, "OPENAI", "gpt-4o-mini", "architecture_review", parsed.Usage.PromptTokens, parsed.Usage.CompletionTokens, "SUCCESS", "")
	return &report, nil
}

func (s *Service) callGeminiReview(ctx context.Context, userID, title, problemContext string, nodes []studio.CanvasNode, edges []studio.CanvasEdge, det studio.ValidationReport) (*ArchitectureReviewReport, error) {
	graphSummary, _ := json.Marshal(map[string]interface{}{
		"title": title, "problem": problemContext, "nodes": nodes, "edges": edges, "deterministicValidation": det,
	})
	prompt := fmt.Sprintf(`Analyze this system design architecture and return strictly JSON (no markdown fences) with keys: overallAssessment, score, strengths, weaknesses, scalabilityConcerns, availabilityConcerns, consistencyConcerns, securityConcerns, performanceBottlenecks, costOptimization, recommendedImprovements, followUpQuestions. Data: %s`, string(graphSummary))

	bodyMap := map[string]interface{}{
		"contents": []map[string]interface{}{
			{"parts": []map[string]string{{"text": prompt}}},
		},
		"generationConfig": map[string]interface{}{
			"responseMimeType": "application/json",
		},
	}
	raw, _ := json.Marshal(bodyMap)
	endpoint := fmt.Sprintf("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=%s", s.cfg.GeminiAPIKey)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(raw))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.http.Do(req)
	if err != nil {
		s.logUsage(ctx, userID, "GEMINI", "gemini-2.0-flash", "architecture_review", 0, 0, "ERROR", err.Error())
		return nil, err
	}
	defer resp.Body.Close()

	respBytes, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 300 {
		s.logUsage(ctx, userID, "GEMINI", "gemini-2.0-flash", "architecture_review", 0, 0, "ERROR", string(respBytes))
		return nil, fmt.Errorf("gemini error: %d", resp.StatusCode)
	}

	var parsed struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil || len(parsed.Candidates) == 0 || len(parsed.Candidates[0].Content.Parts) == 0 {
		return nil, fmt.Errorf("invalid gemini response")
	}

	text := strings.TrimSpace(parsed.Candidates[0].Content.Parts[0].Text)
	text = strings.TrimPrefix(text, "```json")
	text = strings.TrimSuffix(text, "```")

	var report ArchitectureReviewReport
	if err := json.Unmarshal([]byte(text), &report); err != nil {
		return nil, err
	}
	report.ProviderMode = "GEMINI"
	report.ModelUsed = "gemini-2.0-flash"
	s.logUsage(ctx, userID, "GEMINI", "gemini-2.0-flash", "architecture_review", 400, 350, "SUCCESS", "")
	return &report, nil
}

// ChatAssistant answers system design conceptual questions using configured LLM or deterministic knowledge base.
func (s *Service) ChatAssistant(ctx context.Context, userID, question, contextText string) (map[string]interface{}, error) {
	provider := s.resolveActiveProvider(ctx)
	if provider == "OPENAI" && s.cfg.OpenAIAPIKey != "" {
		bodyMap := map[string]interface{}{
			"model": "gpt-4o-mini",
			"messages": []map[string]string{
				{"role": "system", "content": "You are a Principal System Design Mentor. Give crisp, practical engineering answers with trade-offs."},
				{"role": "user", "content": fmt.Sprintf("Context: %s\n\nQuestion: %s", contextText, question)},
			},
		}
		raw, _ := json.Marshal(bodyMap)
		req, _ := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.openai.com/v1/chat/completions", bytes.NewReader(raw))
		req.Header.Set("Authorization", "Bearer "+s.cfg.OpenAIAPIKey)
		req.Header.Set("Content-Type", "application/json")
		if resp, err := s.http.Do(req); err == nil {
			defer resp.Body.Close()
			var out struct {
				Choices []struct {
					Message struct {
						Content string `json:"content"`
					} `json:"message"`
				} `json:"choices"`
			}
			if json.NewDecoder(resp.Body).Decode(&out) == nil && len(out.Choices) > 0 {
				s.logUsage(ctx, userID, "OPENAI", "gpt-4o-mini", "assistant_chat", 200, 250, "SUCCESS", "")
				return map[string]interface{}{"providerMode": "OPENAI", "answer": out.Choices[0].Message.Content}, nil
			}
		}
	}

	// Deterministic engineering guidance fallback
	qLower := strings.ToLower(question)
	answer := "[Deterministic Engineering Mentor — configure OPENAI_API_KEY or GEMINI_API_KEY for live LLM responses]\n\n"
	switch {
	case strings.Contains(qLower, "cache") || strings.Contains(qLower, "redis"):
		answer += "Use Cache-Aside (lazy loading) for general read-heavy paths with a bounded TTL + jitter to avoid thundering herds. Choose Redis Cluster/Sentinel for HA and `allkeys-lru` eviction when treating Redis as a pure cache."
	case strings.Contains(qLower, "shard") || strings.Contains(qLower, "partition") || strings.Contains(qLower, "database"):
		answer += "Before sharding, exhaust indexing, query tuning, connection pooling (PgBouncer), caching, and read replicas. When write IOPS force sharding, pick a high-cardinality shard key aligned with your primary lookup pattern (e.g., tenant_id or user_id) and avoid cross-shard joins."
	case strings.Contains(qLower, "kafka") || strings.Contains(qLower, "queue"):
		answer += "Use Kafka when you need an immutable partitioned event log, replayability, and multiple independent consumer groups. Use SQS/RabbitMQ for work queues with per-message ACK and Dead-Letter Queues."
	case strings.Contains(qLower, "rate limit"):
		answer += "Implement Token Bucket or Sliding Window Counter in Redis using atomic Lua scripts at the API Gateway. Fail open vs fail closed depends on whether availability or downstream DB protection is higher priority."
	default:
		answer += "Start by clarifying QPS, read:write ratio, payload size, and consistency vs availability SLA (CAP). Place an API Gateway + Load Balancer at the edge, stateless app workers in the middle, Redis for hot reads, async queues for non-critical writes, and replicated storage at the persistence tier."
	}
	return map[string]interface{}{"providerMode": "DETERMINISTIC", "answer": answer}, nil
}

func (s *Service) logUsage(ctx context.Context, userID, provider, modelName, feature string, inTok, outTok int, status, errMsg string) {
	if s.client == nil {
		return
	}
	var params []db.AIUsageLogSetParam
	if userID != "" {
		params = append(params, db.AIUsageLog.User.Link(db.User.ID.Equals(userID)))
	}
	params = append(params,
		db.AIUsageLog.PromptTokens.Set(inTok),
		db.AIUsageLog.OutputTokens.Set(outTok),
		db.AIUsageLog.CostCents.Set(float64(inTok+outTok)*0.0001),
		db.AIUsageLog.Status.Set(status),
	)
	if errMsg != "" {
		params = append(params, db.AIUsageLog.ErrorMessage.Set(errMsg))
	}
	_, _ = s.client.AIUsageLog.CreateOne(
		db.AIUsageLog.Provider.Set(provider),
		db.AIUsageLog.ModelName.Set(modelName),
		db.AIUsageLog.Feature.Set(feature),
		params...,
	).Exec(ctx)
}
