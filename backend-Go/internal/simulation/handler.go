package simulation

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/pkg/errors"
	"go-mini-setup/pkg/middleware"
	"go-mini-setup/pkg/response"
)

type Handler struct {
	client *db.PrismaClient
}

func NewHandler(client *db.PrismaClient) *Handler {
	return &Handler{client: client}
}

type StartSimulationRequest struct {
	IncidentSlug string `json:"incidentSlug"`
}

type ActionRequest struct {
	Action string `json:"action"`
}

type CompleteRequest struct {
	RootCause string `json:"rootCause"`
}

func (h *Handler) ListIncidents(w http.ResponseWriter, r *http.Request) {
	category := strings.TrimSpace(r.URL.Query().Get("category"))
	difficulty := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("difficulty")))

	var filters []db.IncidentWhereParam
	filters = append(filters, db.Incident.IsPublished.Equals(true))
	if category != "" && category != "ALL" {
		filters = append(filters, db.Incident.Category.Equals(category))
	}
	if difficulty != "" && difficulty != "ALL" {
		filters = append(filters, db.Incident.Difficulty.Equals(db.Difficulty(difficulty)))
	}

	incidents, err := h.client.Incident.FindMany(filters...).OrderBy(db.Incident.CreatedAt.Order(db.SortOrderAsc)).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Incidents fetched", incidents)
}

func (h *Handler) GetIncident(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	inc, err := h.client.Incident.FindUnique(db.Incident.Slug.Equals(slug)).Exec(r.Context())
	if err != nil || inc == nil {
		errors.HandleError(w, errors.NewNotFoundError("incident scenario not found"))
		return
	}
	response.Success(w, http.StatusOK, "Incident loaded", inc)
}

func (h *Handler) StartSimulation(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}

	var req StartSimulationRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.IncidentSlug == "" {
		errors.HandleError(w, errors.NewBadRequestError("incidentSlug is required"))
		return
	}

	inc, err := h.client.Incident.FindUnique(db.Incident.Slug.Equals(req.IncidentSlug)).Exec(r.Context())
	if err != nil || inc == nil {
		errors.HandleError(w, errors.NewNotFoundError("incident scenario not found"))
		return
	}

	var rules SimulationRules
	_ = json.Unmarshal(inc.SimulationRules, &rules)

	initialSnapshot, initialLogs := ComputeNextTick(rules, MetricsSnapshot{Tick: 0}, []string{}, "")
	historyJSON, _ := json.Marshal([]MetricsSnapshot{initialSnapshot})
	currentJSON, _ := json.Marshal(initialSnapshot)
	logsJSON, _ := json.Marshal(initialLogs)

	created, err := h.client.SimulationSession.CreateOne(
		db.SimulationSession.Incident.Link(db.Incident.ID.Equals(inc.ID)),
		db.SimulationSession.User.Link(db.User.ID.Equals(userID)),
		db.SimulationSession.CurrentArchitecture.Set(inc.InitialArchitecture),
		db.SimulationSession.CurrentMetrics.Set(db.JSON(currentJSON)),
		db.SimulationSession.CurrentTick.Set(initialSnapshot.Tick),
		db.SimulationSession.ElapsedSeconds.Set(5),
		db.SimulationSession.MetricsHistory.Set(db.JSON(historyJSON)),
		db.SimulationSession.Logs.Set(db.JSON(logsJSON)),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	session, _ := h.client.SimulationSession.FindUnique(db.SimulationSession.ID.Equals(created.ID)).With(
		db.SimulationSession.Incident.Fetch(),
	).Exec(r.Context())

	response.Success(w, http.StatusCreated, "Simulation session started", session)
}

func (h *Handler) GetSession(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")

	session, err := h.client.SimulationSession.FindUnique(
		db.SimulationSession.ID.Equals(id),
	).With(
		db.SimulationSession.Incident.Fetch(),
		db.SimulationSession.Evaluation.Fetch(),
	).Exec(r.Context())
	if err != nil || session == nil {
		errors.HandleError(w, errors.NewNotFoundError("simulation session not found"))
		return
	}
	if session.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("forbidden"))
		return
	}
	response.Success(w, http.StatusOK, "Simulation session loaded", session)
}

func (h *Handler) TickSimulation(w http.ResponseWriter, r *http.Request) {
	h.advanceSimulation(w, r, "")
}

func (h *Handler) ApplyAction(w http.ResponseWriter, r *http.Request) {
	var req ActionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Action) == "" {
		errors.HandleError(w, errors.NewBadRequestError("action is required"))
		return
	}
	h.advanceSimulation(w, r, strings.TrimSpace(req.Action))
}

func (h *Handler) advanceSimulation(w http.ResponseWriter, r *http.Request, newAction string) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")

	session, err := h.client.SimulationSession.FindUnique(
		db.SimulationSession.ID.Equals(id),
	).With(
		db.SimulationSession.Incident.Fetch(),
	).Exec(r.Context())
	if err != nil || session == nil {
		errors.HandleError(w, errors.NewNotFoundError("simulation session not found"))
		return
	}
	if session.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("forbidden"))
		return
	}
	if session.Status != db.SimulationStatusActive {
		errors.HandleError(w, errors.NewBadRequestError("simulation session is already completed"))
		return
	}

	var rules SimulationRules
	_ = json.Unmarshal(session.Incident().SimulationRules, &rules)

	var prevMetrics MetricsSnapshot
	_ = json.Unmarshal(session.CurrentMetrics, &prevMetrics)

	var history []MetricsSnapshot
	_ = json.Unmarshal(session.MetricsHistory, &history)

	var applied []string
	_ = json.Unmarshal(session.AppliedActions, &applied)

	var logs []LogEntry
	_ = json.Unmarshal(session.Logs, &logs)

	if newAction != "" && !hasAction(applied, newAction) {
		applied = append(applied, newAction)
	}

	nextMetrics, newLogs := ComputeNextTick(rules, prevMetrics, applied, newAction)
	history = append(history, nextMetrics)
	if len(history) > 40 {
		history = history[len(history)-40:]
	}
	logs = append(logs, newLogs...)
	if len(logs) > 60 {
		logs = logs[len(logs)-60:]
	}

	appliedJSON, _ := json.Marshal(applied)
	currentJSON, _ := json.Marshal(nextMetrics)
	historyJSON, _ := json.Marshal(history)
	logsJSON, _ := json.Marshal(logs)

	_, err = h.client.SimulationSession.FindUnique(
		db.SimulationSession.ID.Equals(id),
	).Update(
		db.SimulationSession.CurrentTick.Set(nextMetrics.Tick),
		db.SimulationSession.ElapsedSeconds.Set(session.ElapsedSeconds+5),
		db.SimulationSession.AppliedActions.Set(db.JSON(appliedJSON)),
		db.SimulationSession.CurrentMetrics.Set(db.JSON(currentJSON)),
		db.SimulationSession.MetricsHistory.Set(db.JSON(historyJSON)),
		db.SimulationSession.Logs.Set(db.JSON(logsJSON)),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	updated, _ := h.client.SimulationSession.FindUnique(db.SimulationSession.ID.Equals(id)).With(
		db.SimulationSession.Incident.Fetch(),
	).Exec(r.Context())
	response.Success(w, http.StatusOK, "Simulation updated", updated)
}

func (h *Handler) CompleteSimulation(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")

	var req CompleteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid payload"))
		return
	}

	session, err := h.client.SimulationSession.FindUnique(
		db.SimulationSession.ID.Equals(id),
	).With(
		db.SimulationSession.Incident.Fetch(),
	).Exec(r.Context())
	if err != nil || session == nil {
		errors.HandleError(w, errors.NewNotFoundError("simulation session not found"))
		return
	}
	if session.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("forbidden"))
		return
	}

	inc := session.Incident()
	var rules SimulationRules
	_ = json.Unmarshal(inc.SimulationRules, &rules)
	var applied []string
	_ = json.Unmarshal(session.AppliedActions, &applied)
	var history []MetricsSnapshot
	_ = json.Unmarshal(session.MetricsHistory, &history)

	evalOut := EvaluateSession(rules, applied, history, req.RootCause, session.ElapsedSeconds)
	strengthsJSON, _ := json.Marshal(evalOut.Strengths)
	improvementsJSON, _ := json.Marshal(evalOut.Improvements)

	status := db.SimulationStatusResolved
	if evalOut.OverallScore < 55 {
		status = db.SimulationStatusFailed
	}

	now := time.Now().UTC()
	_, _ = h.client.SimulationSession.FindUnique(
		db.SimulationSession.ID.Equals(id),
	).Update(
		db.SimulationSession.Status.Set(status),
		db.SimulationSession.RootCauseGuess.Set(req.RootCause),
		db.SimulationSession.CompletedAt.Set(now),
	).Exec(r.Context())

	evalRecord, err := h.client.IncidentEvaluation.CreateOne(
		db.IncidentEvaluation.Session.Link(db.SimulationSession.ID.Equals(id)),
		db.IncidentEvaluation.User.Link(db.User.ID.Equals(userID)),
		db.IncidentEvaluation.Incident.Link(db.Incident.ID.Equals(inc.ID)),
		db.IncidentEvaluation.RootCauseScore.Set(evalOut.RootCauseScore),
		db.IncidentEvaluation.SolutionCorrectnessScore.Set(evalOut.SolutionCorrectnessScore),
		db.IncidentEvaluation.RecoveryTimeSeconds.Set(evalOut.RecoveryTimeSeconds),
		db.IncidentEvaluation.AvailabilityPct.Set(evalOut.AvailabilityPct),
		db.IncidentEvaluation.PerformanceScore.Set(evalOut.PerformanceScore),
		db.IncidentEvaluation.CostTradeoffScore.Set(evalOut.CostTradeoffScore),
		db.IncidentEvaluation.OverallScore.Set(evalOut.OverallScore),
		db.IncidentEvaluation.Summary.Set(evalOut.Summary),
		db.IncidentEvaluation.Strengths.Set(db.JSON(strengthsJSON)),
		db.IncidentEvaluation.Improvements.Set(db.JSON(improvementsJSON)),
	).Exec(r.Context())
	if err != nil {
		// If already evaluated, fetch existing
		existingEval, fErr := h.client.IncidentEvaluation.FindUnique(db.IncidentEvaluation.SessionID.Equals(id)).Exec(r.Context())
		if fErr == nil && existingEval != nil {
			response.Success(w, http.StatusOK, "Incident evaluation loaded", existingEval)
			return
		}
		errors.HandleError(w, err)
		return
	}

	// Award XP & update leaderboard
	xp := inc.XpReward
	if evalOut.OverallScore < 60 {
		xp = xp / 3
	}
	h.awardIncidentXP(r.Context(), userID, xp, status == db.SimulationStatusResolved)

	response.Success(w, http.StatusOK, "Incident evaluation report generated", evalRecord)
}

func (h *Handler) awardIncidentXP(ctx context.Context, userID string, xp int, resolved bool) {
	if prof, err := h.client.UserProfile.FindUnique(db.UserProfile.UserID.Equals(userID)).Exec(ctx); err == nil && prof != nil {
		_, _ = h.client.UserProfile.FindUnique(db.UserProfile.UserID.Equals(userID)).Update(
			db.UserProfile.Xp.Set(prof.Xp + xp),
			db.UserProfile.LastActiveAt.Set(time.Now().UTC()),
		).Exec(ctx)
	}
	if lb, err := h.client.LeaderboardEntry.FindUnique(db.LeaderboardEntry.UserID.Equals(userID)).Exec(ctx); err == nil && lb != nil {
		incCount := lb.IncidentsResolved
		if resolved {
			incCount++
		}
		_, _ = h.client.LeaderboardEntry.FindUnique(db.LeaderboardEntry.UserID.Equals(userID)).Update(
			db.LeaderboardEntry.TotalXp.Set(lb.TotalXp + xp),
			db.LeaderboardEntry.WeeklyXp.Set(lb.WeeklyXp + xp),
			db.LeaderboardEntry.MonthlyXp.Set(lb.MonthlyXp + xp),
			db.LeaderboardEntry.IncidentsResolved.Set(incCount),
		).Exec(ctx)
	}
}

func (h *Handler) ListMySessions(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	sessions, err := h.client.SimulationSession.FindMany(
		db.SimulationSession.UserID.Equals(userID),
	).OrderBy(db.SimulationSession.StartedAt.Order(db.SortOrderDesc)).With(
		db.SimulationSession.Incident.Fetch(),
		db.SimulationSession.Evaluation.Fetch(),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Simulation history fetched", sessions)
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Route("/incidents", func(r chi.Router) {
		r.Get("/", h.ListIncidents)
		r.Get("/{slug}", h.GetIncident)
	})

	r.Route("/simulations", func(r chi.Router) {
		r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
		r.Get("/history", h.ListMySessions)
		r.Post("/start", h.StartSimulation)
		r.Get("/{id}", h.GetSession)
		r.Post("/{id}/tick", h.TickSimulation)
		r.Post("/{id}/action", h.ApplyAction)
		r.Post("/{id}/complete", h.CompleteSimulation)
	})
}
