package interview

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"

	"go-mini-setup/internal/ai"
	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/studio"
	"go-mini-setup/pkg/errors"
	"go-mini-setup/pkg/middleware"
	"go-mini-setup/pkg/response"
)

type Handler struct {
	client *db.PrismaClient
	aiSvc  *ai.Service
}

func NewHandler(client *db.PrismaClient, aiSvc *ai.Service) *Handler {
	return &Handler{client: client, aiSvc: aiSvc}
}

type ScenarioPreset struct {
	ID              string   `json:"id"`
	CompanyStyle    string   `json:"companyStyle"`
	Topic           string   `json:"topic"`
	Difficulty      string   `json:"difficulty"`
	DurationMinutes int      `json:"durationMinutes"`
	Prompt          string   `json:"prompt"`
	FocusAreas      []string `json:"focusAreas"`
}

func GetInterviewScenarios() []ScenarioPreset {
	return []ScenarioPreset{
		{ID: "meta-newsfeed", CompanyStyle: "Meta", Topic: "Design Facebook News Feed", Difficulty: "HARD", DurationMinutes: 45, Prompt: "Design a personalized social News Feed supporting 500M DAU with fan-out on write vs read trade-offs.", FocusAreas: []string{"Fan-out hybrid", "Redis timeline cache", "Celebrity hot-key mitigation"}},
		{ID: "uber-dispatch", CompanyStyle: "Uber", Topic: "Design Real-Time Ride Matching", Difficulty: "HARD", DurationMinutes: 45, Prompt: "Design a low-latency geospatial ride matching service pairing 5M active drivers with riders.", FocusAreas: []string{"Geohash/H3 indexing", "WebSocket location stream", "Distributed locking"}},
		{ID: "stripe-payments", CompanyStyle: "Stripe", Topic: "Design Idempotent Payment Gateway", Difficulty: "EXPERT", DurationMinutes: 60, Prompt: "Design a globally consistent payment ledger handling retries, double-spend prevention, and webhooks.", FocusAreas: []string{"Idempotency keys", "Double-entry ledger", "Outbox pattern"}},
		{ID: "netflix-streaming", CompanyStyle: "Netflix", Topic: "Design Adaptive Video Streaming", Difficulty: "HARD", DurationMinutes: 45, Prompt: "Design a global VOD streaming platform with transcoding pipelines and multi-CDN steering.", FocusAreas: []string{"HLS/DASH chunking", "Open Connect CDN", "Metadata caching"}},
		{ID: "google-drive", CompanyStyle: "Google", Topic: "Design Cloud File Sync (Google Drive)", Difficulty: "HARD", DurationMinutes: 45, Prompt: "Design block-level file chunking, deduplication, conflict resolution, and offline sync.", FocusAreas: []string{"Chunking & hashing", "Metadata ACID vs Blob", "Long-poll/WS sync"}},
		{ID: "cloudflare-ratelimiter", CompanyStyle: "Cloudflare", Topic: "Design Distributed Edge Rate Limiter", Difficulty: "MEDIUM", DurationMinutes: 45, Prompt: "Design a multi-POP distributed rate limiter enforcing 100k rules with <2ms overhead.", FocusAreas: []string{"Sliding window counter", "Redis Lua atomicity", "Eventual sync"}},
		{ID: "whatsapp-chat", CompanyStyle: "Meta / WhatsApp", Topic: "Design End-to-End Encrypted Chat", Difficulty: "MEDIUM", DurationMinutes: 45, Prompt: "Design 1:1 and group messaging with presence, offline delivery, and read receipts.", FocusAreas: []string{"Stateful WS gateways", "Message persistence", "Offline queue"}},
		{ID: "amazon-checkout", CompanyStyle: "Amazon", Topic: "Design Flash-Sale E-Commerce Checkout", Difficulty: "HARD", DurationMinutes: 45, Prompt: "Design inventory reservation and checkout during 100x Prime Day traffic spikes.", FocusAreas: []string{"Optimistic concurrency", "Reservation TTL", "Saga orchestration"}},
		{ID: "twitter-trends", CompanyStyle: "X / Twitter", Topic: "Design Real-Time Trending Topics", Difficulty: "MEDIUM", DurationMinutes: 30, Prompt: "Design a streaming analytics pipeline computing top-K hashtags across sliding windows.", FocusAreas: []string{"Kafka stream", "Count-Min Sketch", "Time-decay ranking"}},
		{ID: "datadog-metrics", CompanyStyle: "Datadog", Topic: "Design Time-Series Metrics Ingestion", Difficulty: "EXPERT", DurationMinutes: 60, Prompt: "Design a metrics ingestion and alerting pipeline handling 50M datapoints/sec.", FocusAreas: []string{"TSDB compression", "Rollups", "Consistent hashing"}},
	}
}

func (h *Handler) ListScenarios(w http.ResponseWriter, r *http.Request) {
	response.Success(w, http.StatusOK, "Interview scenarios loaded", GetInterviewScenarios())
}

type StartInterviewRequest struct {
	CompanyStyle    string `json:"companyStyle"`
	Difficulty      string `json:"difficulty"`
	DurationMinutes int    `json:"durationMinutes"`
	Topic           string `json:"topic"`
	Prompt          string `json:"prompt"`
}

func (h *Handler) StartInterview(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}

	var req StartInterviewRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid payload"))
		return
	}
	if req.CompanyStyle == "" {
		req.CompanyStyle = "FAANG"
	}
	if req.Difficulty == "" {
		req.Difficulty = "MEDIUM"
	}
	if req.DurationMinutes <= 0 {
		req.DurationMinutes = 45
	}
	if req.Topic == "" {
		req.Topic = "Design a Scalable URL Shortener"
	}
	if req.Prompt == "" {
		req.Prompt = fmt.Sprintf("Design %s for 50M daily active users with high availability and low tail latency.", req.Topic)
	}

	session, err := h.client.InterviewSession.CreateOne(
		db.InterviewSession.User.Link(db.User.ID.Equals(userID)),
		db.InterviewSession.CompanyStyle.Set(req.CompanyStyle),
		db.InterviewSession.Topic.Set(req.Topic),
		db.InterviewSession.Prompt.Set(req.Prompt),
		db.InterviewSession.Difficulty.Set(db.Difficulty(strings.ToUpper(req.Difficulty))),
		db.InterviewSession.DurationMinutes.Set(req.DurationMinutes),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	opening := fmt.Sprintf("Welcome to your %s-style System Design Interview (%d min, %s). Today's prompt: %s\n\nLet's start with Stage 1: Requirements & Constraints. What clarifying questions do you have around scale, consistency, or SLAs?", req.CompanyStyle, req.DurationMinutes, req.Difficulty, req.Prompt)
	_, _ = h.client.InterviewMessage.CreateOne(
		db.InterviewMessage.Session.Link(db.InterviewSession.ID.Equals(session.ID)),
		db.InterviewMessage.Role.Set("INTERVIEWER"),
		db.InterviewMessage.Content.Set(opening),
		db.InterviewMessage.Stage.Set("CLARIFICATION"),
	).Exec(r.Context())

	loaded, _ := h.client.InterviewSession.FindUnique(db.InterviewSession.ID.Equals(session.ID)).With(
		db.InterviewSession.Messages.Fetch().OrderBy(db.InterviewMessage.CreatedAt.Order(db.SortOrderAsc)),
	).Exec(r.Context())
	response.Success(w, http.StatusCreated, "Mock interview started", loaded)
}

func (h *Handler) ListMyInterviews(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	list, err := h.client.InterviewSession.FindMany(
		db.InterviewSession.UserID.Equals(userID),
	).OrderBy(db.InterviewSession.StartedAt.Order(db.SortOrderDesc)).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Interview sessions fetched", list)
}

func (h *Handler) GetInterview(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")
	session, err := h.client.InterviewSession.FindUnique(db.InterviewSession.ID.Equals(id)).With(
		db.InterviewSession.Messages.Fetch().OrderBy(db.InterviewMessage.CreatedAt.Order(db.SortOrderAsc)),
	).Exec(r.Context())
	if err != nil || session == nil {
		errors.HandleError(w, errors.NewNotFoundError("interview session not found"))
		return
	}
	if session.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("forbidden"))
		return
	}
	response.Success(w, http.StatusOK, "Interview session loaded", session)
}

type InterviewTurnRequest struct {
	Message          string                 `json:"message"`
	Stage            string                 `json:"stage,omitempty"`
	Nodes            []studio.CanvasNode    `json:"nodes,omitempty"`
	Edges            []studio.CanvasEdge    `json:"edges,omitempty"`
	CapacityEstimate map[string]interface{} `json:"capacityEstimate,omitempty"`
}

func (h *Handler) SendTurn(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")
	session, err := h.client.InterviewSession.FindUnique(db.InterviewSession.ID.Equals(id)).Exec(r.Context())
	if err != nil || session == nil {
		errors.HandleError(w, errors.NewNotFoundError("interview session not found"))
		return
	}
	if session.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("forbidden"))
		return
	}

	var req InterviewTurnRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid payload"))
		return
	}
	stage := req.Stage
	if stage == "" {
		stage = session.CurrentStage
	}

	if req.Message != "" {
		_, _ = h.client.InterviewMessage.CreateOne(
			db.InterviewMessage.Session.Link(db.InterviewSession.ID.Equals(id)),
			db.InterviewMessage.Role.Set("USER"),
			db.InterviewMessage.Content.Set(req.Message),
			db.InterviewMessage.Stage.Set(stage),
		).Exec(r.Context())
	}

	// Persist architecture & capacity updates if included
	var updateParams []db.InterviewSessionSetParam
	if len(req.Nodes) > 0 || len(req.Edges) > 0 {
		archJSON, _ := json.Marshal(map[string]interface{}{"nodes": req.Nodes, "edges": req.Edges})
		updateParams = append(updateParams, db.InterviewSession.ArchitectureJSON.Set(db.JSON(archJSON)))
	}
	if req.CapacityEstimate != nil {
		capJSON, _ := json.Marshal(req.CapacityEstimate)
		updateParams = append(updateParams, db.InterviewSession.CapacityEstimate.Set(db.JSON(capJSON)))
	}
	if stage != "" {
		updateParams = append(updateParams, db.InterviewSession.CurrentStage.Set(stage))
	}
	if len(updateParams) > 0 {
		_, _ = h.client.InterviewSession.FindUnique(db.InterviewSession.ID.Equals(id)).Update(updateParams...).Exec(r.Context())
	}

	// Generate structured interviewer reply
	reply := h.generateInterviewerReply(session, stage, req)
	msg, _ := h.client.InterviewMessage.CreateOne(
		db.InterviewMessage.Session.Link(db.InterviewSession.ID.Equals(id)),
		db.InterviewMessage.Role.Set("INTERVIEWER"),
		db.InterviewMessage.Content.Set(reply),
		db.InterviewMessage.Stage.Set(stage),
	).Exec(r.Context())

	response.Success(w, http.StatusOK, "Interviewer responded", msg)
}

func (h *Handler) generateInterviewerReply(session *db.InterviewSessionModel, stage string, req InterviewTurnRequest) string {
	switch strings.ToUpper(stage) {
	case "CLARIFICATION":
		return fmt.Sprintf("Good clarifying points for %s. Assume 10M DAU, 10:1 read-to-write ratio, 99.99%% availability SLA, and <150ms p95 global latency. Let's move to Capacity Estimation (QPS, peak bandwidth, and 5-year storage).", session.Topic)
	case "CAPACITY":
		return "Solid back-of-the-envelope numbers. Notice peak QPS is typically 2x-3x average QPS. Now sketch your High-Level Architecture on the canvas: show client ingress, gateway/LB, application tier, caching, async queues, and persistence."
	case "ARCHITECTURE":
		if len(req.Nodes) > 0 {
			det := studio.ValidateArchitecture(req.Nodes, req.Edges, "HLD")
			if len(det.Findings) > 0 {
				return fmt.Sprintf("Looking at your current diagram (%d components), I see a potential risk: %s (%s). How would you address this, and what happens if Redis becomes unavailable under peak load?", len(req.Nodes), det.Findings[0].Title, det.Findings[0].Recommendation)
			}
			return "Your high-level topology covers the core tiers nicely! Let's deep dive: how would you handle database write bottlenecks, hot-key skew, and cross-region failover?"
		}
		return "Please place your components on the architecture canvas and walk me through the end-to-end read and write paths."
	default:
		return "Good trade-off analysis. One last probe: how would you prevent duplicate writes/payments during network partitions, and what golden signals would trigger an alert before users notice?"
	}
}

func (h *Handler) CompleteInterview(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")
	session, err := h.client.InterviewSession.FindUnique(db.InterviewSession.ID.Equals(id)).With(
		db.InterviewSession.Messages.Fetch(),
	).Exec(r.Context())
	if err != nil || session == nil {
		errors.HandleError(w, errors.NewNotFoundError("interview session not found"))
		return
	}
	if session.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("forbidden"))
		return
	}

	var req InterviewTurnRequest
	_ = json.NewDecoder(r.Body).Decode(&req)

	nodes := req.Nodes
	edges := req.Edges
	if len(nodes) == 0 {
		var saved struct {
			Nodes []studio.CanvasNode `json:"nodes"`
			Edges []studio.CanvasEdge `json:"edges"`
		}
		_ = json.Unmarshal(session.ArchitectureJSON, &saved)
		nodes = saved.Nodes
		edges = saved.Edges
	}

	review, _ := h.aiSvc.ReviewArchitecture(r.Context(), userID, session.Topic, session.Prompt, nodes, edges, "HLD")
	userMsgCount := 0
	for _, m := range session.Messages() {
		if m.Role == "USER" {
			userMsgCount++
		}
	}

	commScore := minScore(60 + userMsgCount*8)
	reqScore := minScore(65 + userMsgCount*7)
	archScore := review.Score
	overall := (archScore*3 + commScore + reqScore) / 5

	dimensions := map[string]int{
		"Requirements Gathering": reqScore,
		"Architecture Design":    archScore,
		"Scalability":            minScore(archScore + 4),
		"Reliability":            minScore(archScore),
		"Database Design":        minScore(archScore - 2),
		"Security":               minScore(archScore - 3),
		"Trade-off Analysis":     commScore,
		"Communication":          commScore,
		"Problem Solving":        overall,
	}
	dimJSON, _ := json.Marshal(dimensions)
	strJSON, _ := json.Marshal(review.Strengths)
	weakJSON, _ := json.Marshal(review.Weaknesses)
	recJSON, _ := json.Marshal(review.RecommendedImprovements)

	_, _ = h.client.InterviewSession.FindUnique(db.InterviewSession.ID.Equals(id)).Update(
		db.InterviewSession.Status.Set(db.InterviewStatusCompleted),
		db.InterviewSession.CurrentStage.Set("COMPLETED"),
		db.InterviewSession.CompletedAt.Set(time.Now().UTC()),
	).Exec(r.Context())

	report, err := h.client.EvaluationReport.CreateOne(
		db.EvaluationReport.User.Link(db.User.ID.Equals(userID)),
		db.EvaluationReport.TargetType.Set("INTERVIEW"),
		db.EvaluationReport.TargetID.Set(id),
		db.EvaluationReport.OverallScore.Set(overall),
		db.EvaluationReport.Dimensions.Set(db.JSON(dimJSON)),
		db.EvaluationReport.Summary.Set(review.OverallAssessment),
		db.EvaluationReport.Strengths.Set(db.JSON(strJSON)),
		db.EvaluationReport.Weaknesses.Set(db.JSON(weakJSON)),
		db.EvaluationReport.Recommendations.Set(db.JSON(recJSON)),
		db.EvaluationReport.ProviderMode.Set(review.ProviderMode),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Interview scorecard generated", report)
}

func minScore(v int) int {
	if v > 98 {
		return 98
	}
	if v < 35 {
		return 35
	}
	return v
}

type AIReviewHTTPRequest struct {
	Title          string              `json:"title"`
	ProblemContext string              `json:"problemContext"`
	Kind           string              `json:"kind"`
	Nodes          []studio.CanvasNode `json:"nodes"`
	Edges          []studio.CanvasEdge `json:"edges"`
}

func (h *Handler) AIReviewEndpoint(w http.ResponseWriter, r *http.Request) {
	userID, _ := middleware.GetUserID(r.Context())
	var req AIReviewHTTPRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid JSON"))
		return
	}
	report, err := h.aiSvc.ReviewArchitecture(r.Context(), userID, req.Title, req.ProblemContext, req.Nodes, req.Edges, req.Kind)
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Architecture review generated", report)
}

type AIChatRequest struct {
	Question string `json:"question"`
	Context  string `json:"context"`
}

func (h *Handler) AIChatEndpoint(w http.ResponseWriter, r *http.Request) {
	userID, _ := middleware.GetUserID(r.Context())
	var req AIChatRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Question) == "" {
		errors.HandleError(w, errors.NewBadRequestError("question is required"))
		return
	}
	res, err := h.aiSvc.ChatAssistant(r.Context(), userID, req.Question, req.Context)
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Assistant reply generated", res)
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Route("/ai", func(r chi.Router) {
		r.Use(middleware.OptionalAuth(jwtSecret, jwtIssuer, jwtAudience))
		r.Post("/review", h.AIReviewEndpoint)
		r.Post("/chat", h.AIChatEndpoint)
	})

	r.Route("/interviews", func(r chi.Router) {
		r.Get("/scenarios", h.ListScenarios)

		r.Group(func(r chi.Router) {
			r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
			r.Get("/", h.ListMyInterviews)
			r.Post("/start", h.StartInterview)
			r.Get("/{id}", h.GetInterview)
			r.Post("/{id}/turn", h.SendTurn)
			r.Post("/{id}/complete", h.CompleteInterview)
		})
	})
}
