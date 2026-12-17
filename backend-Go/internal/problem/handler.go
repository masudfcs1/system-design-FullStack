package problem

import (
	"context"
	"encoding/json"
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

type SubmitProblemRequest struct {
	ArchitectureID *string             `json:"architectureId,omitempty"`
	Nodes          []studio.CanvasNode `json:"nodes"`
	Edges          []studio.CanvasEdge `json:"edges"`
	Notes          string              `json:"notes"`
	HintsUsed      int                 `json:"hintsUsed"`
	RunAIReview    bool                `json:"runAiReview"`
}

type NoteRequest struct {
	Content string `json:"content"`
}

func (h *Handler) ListProblems(w http.ResponseWriter, r *http.Request) {
	kind := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("kind")))
	difficulty := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("difficulty")))
	category := strings.TrimSpace(r.URL.Query().Get("category"))
	company := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("company")))
	top100Only := r.URL.Query().Get("top100") == "true"
	search := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))

	var filters []db.ProblemWhereParam
	filters = append(filters, db.Problem.IsPublished.Equals(true))
	if kind == "HLD" || kind == "LLD" {
		filters = append(filters, db.Problem.Kind.Equals(db.ProblemKind(kind)))
	}
	if difficulty != "" && difficulty != "ALL" {
		filters = append(filters, db.Problem.Difficulty.Equals(db.Difficulty(difficulty)))
	}
	if category != "" && category != "ALL" {
		filters = append(filters, db.Problem.Category.Equals(category))
	}
	if top100Only {
		filters = append(filters, db.Problem.IsTop100.Equals(true))
	}

	problems, err := h.client.Problem.FindMany(filters...).OrderBy(
		db.Problem.FrequencyRank.Order(db.SortOrderAsc),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	userID, hasUser := middleware.GetUserID(r.Context())
	solvedMap := make(map[string]bool)
	bookmarkMap := make(map[string]bool)
	if hasUser {
		if subs, err := h.client.ProblemSubmission.FindMany(
			db.ProblemSubmission.UserID.Equals(userID),
			db.ProblemSubmission.Status.Equals("ACCEPTED"),
		).Exec(r.Context()); err == nil {
			for _, s := range subs {
				solvedMap[s.ProblemID] = true
			}
		}
		if bms, err := h.client.ProblemBookmark.FindMany(
			db.ProblemBookmark.UserID.Equals(userID),
		).Exec(r.Context()); err == nil {
			for _, b := range bms {
				bookmarkMap[b.ProblemID] = true
			}
		}
	}

	out := make([]map[string]interface{}, 0, len(problems))
	for _, p := range problems {
		var companies []string
		_ = json.Unmarshal(p.Companies, &companies)
		var tags []string
		_ = json.Unmarshal(p.Tags, &tags)

		if company != "" && company != "all" {
			matched := false
			for _, c := range companies {
				if strings.EqualFold(c, company) {
					matched = true
					break
				}
			}
			if !matched {
				continue
			}
		}
		if search != "" {
			haystack := strings.ToLower(p.Title + " " + p.Category + " " + p.Summary + " " + strings.Join(companies, " ") + " " + strings.Join(tags, " "))
			if !strings.Contains(haystack, search) {
				continue
			}
		}
		acceptRate := 0.0
		if p.TotalSubmissions > 0 {
			acceptRate = float64(p.AcceptedSubmissions) * 100.0 / float64(p.TotalSubmissions)
		}
		out = append(out, map[string]interface{}{
			"id":                  p.ID,
			"slug":                p.Slug,
			"title":               p.Title,
			"kind":                p.Kind,
			"difficulty":          p.Difficulty,
			"category":            p.Category,
			"summary":             p.Summary,
			"companies":           companies,
			"tags":                tags,
			"isTop100":            p.IsTop100,
			"frequencyRank":       p.FrequencyRank,
			"xpReward":            p.XpReward,
			"totalSubmissions":    p.TotalSubmissions,
			"acceptedSubmissions": p.AcceptedSubmissions,
			"acceptanceRate":      acceptRate,
			"isDemo":              p.IsDemo,
			"solved":              solvedMap[p.ID],
			"bookmarked":          bookmarkMap[p.ID],
		})
	}
	response.Success(w, http.StatusOK, "Problems fetched", out)
}

func (h *Handler) GetProblem(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	p, err := h.client.Problem.FindUnique(
		db.Problem.Slug.Equals(slug),
	).With(
		db.Problem.Hints.Fetch().OrderBy(db.ProblemHint.Level.Order(db.SortOrderAsc)),
	).Exec(r.Context())
	if err != nil || p == nil {
		errors.HandleError(w, errors.NewNotFoundError("problem not found"))
		return
	}

	userID, hasUser := middleware.GetUserID(r.Context())
	var submissions []db.ProblemSubmissionModel
	var noteContent string
	bookmarked := false
	if hasUser {
		submissions, _ = h.client.ProblemSubmission.FindMany(
			db.ProblemSubmission.ProblemID.Equals(p.ID),
			db.ProblemSubmission.UserID.Equals(userID),
		).OrderBy(db.ProblemSubmission.CreatedAt.Order(db.SortOrderDesc)).Exec(r.Context())

		if note, err := h.client.ProblemNote.FindUnique(
			db.ProblemNote.ProblemIDUserID(db.ProblemNote.ProblemID.Equals(p.ID), db.ProblemNote.UserID.Equals(userID)),
		).Exec(r.Context()); err == nil && note != nil {
			noteContent = note.Content
		}
		if bm, err := h.client.ProblemBookmark.FindUnique(
			db.ProblemBookmark.ProblemIDUserID(db.ProblemBookmark.ProblemID.Equals(p.ID), db.ProblemBookmark.UserID.Equals(userID)),
		).Exec(r.Context()); err == nil && bm != nil {
			bookmarked = true
		}
	}

	response.Success(w, http.StatusOK, "Problem details loaded", map[string]interface{}{
		"problem":     p,
		"submissions": submissions,
		"note":        noteContent,
		"bookmarked":  bookmarked,
	})
}

func (h *Handler) SubmitSolution(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	slug := chi.URLParam(r, "slug")
	p, err := h.client.Problem.FindUnique(db.Problem.Slug.Equals(slug)).Exec(r.Context())
	if err != nil || p == nil {
		errors.HandleError(w, errors.NewNotFoundError("problem not found"))
		return
	}

	var req SubmitProblemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid submission JSON"))
		return
	}

	detReport := studio.ValidateArchitecture(req.Nodes, req.Edges, string(p.Kind))
	penalty := req.HintsUsed * 5
	if penalty > 25 {
		penalty = 25
	}
	finalScore := detReport.Score - penalty
	if finalScore < 0 {
		finalScore = 0
	}
	status := "NEEDS_WORK"
	if finalScore >= 65 {
		status = "ACCEPTED"
	}

	var aiReportObj *ai.ArchitectureReviewReport
	if req.RunAIReview && h.aiSvc != nil {
		aiReportObj, _ = h.aiSvc.ReviewArchitecture(r.Context(), userID, p.Title, p.Description, req.Nodes, req.Edges, string(p.Kind))
	}

	designJSON, _ := json.Marshal(map[string]interface{}{"nodes": req.Nodes, "edges": req.Edges})
	detJSON, _ := json.Marshal(detReport)

	xpEarned := 0
	if status == "ACCEPTED" {
		xpEarned = p.XpReward - (req.HintsUsed * 10)
		if xpEarned < 40 {
			xpEarned = 40
		}
	}

	params := []db.ProblemSubmissionSetParam{
		db.ProblemSubmission.HintsUsed.Set(req.HintsUsed),
		db.ProblemSubmission.Status.Set(status),
		db.ProblemSubmission.XpEarned.Set(xpEarned),
	}
	if req.ArchitectureID != nil && *req.ArchitectureID != "" {
		params = append(params, db.ProblemSubmission.ArchitectureID.Set(*req.ArchitectureID))
	}
	if req.Notes != "" {
		params = append(params, db.ProblemSubmission.Notes.Set(req.Notes))
	}
	if aiReportObj != nil {
		aiJSON, _ := json.Marshal(aiReportObj)
		params = append(params, db.ProblemSubmission.AiReport.Set(db.JSON(aiJSON)))
	}

	sub, err := h.client.ProblemSubmission.CreateOne(
		db.ProblemSubmission.Problem.Link(db.Problem.ID.Equals(p.ID)),
		db.ProblemSubmission.User.Link(db.User.ID.Equals(userID)),
		db.ProblemSubmission.DesignJSON.Set(db.JSON(designJSON)),
		db.ProblemSubmission.Score.Set(finalScore),
		db.ProblemSubmission.DeterministicReport.Set(db.JSON(detJSON)),
		params...,
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	// Update problem stats
	acceptedDelta := 0
	if status == "ACCEPTED" {
		acceptedDelta = 1
	}
	_, _ = h.client.Problem.FindUnique(db.Problem.ID.Equals(p.ID)).Update(
		db.Problem.TotalSubmissions.Set(p.TotalSubmissions+1),
		db.Problem.AcceptedSubmissions.Set(p.AcceptedSubmissions+acceptedDelta),
	).Exec(r.Context())

	if xpEarned > 0 {
		h.awardProblemXP(r.Context(), userID, xpEarned)
	}

	response.Success(w, http.StatusCreated, "Solution evaluated and submitted", map[string]interface{}{
		"submission":          sub,
		"deterministicReport": detReport,
		"aiReport":            aiReportObj,
	})
}

func (h *Handler) awardProblemXP(ctx context.Context, userID string, xp int) {
	if prof, err := h.client.UserProfile.FindUnique(db.UserProfile.UserID.Equals(userID)).Exec(ctx); err == nil && prof != nil {
		_, _ = h.client.UserProfile.FindUnique(db.UserProfile.UserID.Equals(userID)).Update(
			db.UserProfile.Xp.Set(prof.Xp+xp),
			db.UserProfile.LastActiveAt.Set(time.Now().UTC()),
		).Exec(ctx)
	}
	solvedSubs, _ := h.client.ProblemSubmission.FindMany(
		db.ProblemSubmission.UserID.Equals(userID),
		db.ProblemSubmission.Status.Equals("ACCEPTED"),
	).Exec(ctx)
	distinct := make(map[string]bool)
	for _, s := range solvedSubs {
		distinct[s.ProblemID] = true
	}
	if lb, err := h.client.LeaderboardEntry.FindUnique(db.LeaderboardEntry.UserID.Equals(userID)).Exec(ctx); err == nil && lb != nil {
		_, _ = h.client.LeaderboardEntry.FindUnique(db.LeaderboardEntry.UserID.Equals(userID)).Update(
			db.LeaderboardEntry.TotalXp.Set(lb.TotalXp+xp),
			db.LeaderboardEntry.WeeklyXp.Set(lb.WeeklyXp+xp),
			db.LeaderboardEntry.MonthlyXp.Set(lb.MonthlyXp+xp),
			db.LeaderboardEntry.ProblemsSolved.Set(len(distinct)),
		).Exec(ctx)
	}
}

func (h *Handler) ToggleBookmark(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	slug := chi.URLParam(r, "slug")
	p, err := h.client.Problem.FindUnique(db.Problem.Slug.Equals(slug)).Exec(r.Context())
	if err != nil || p == nil {
		errors.HandleError(w, errors.NewNotFoundError("problem not found"))
		return
	}

	existing, _ := h.client.ProblemBookmark.FindUnique(
		db.ProblemBookmark.ProblemIDUserID(db.ProblemBookmark.ProblemID.Equals(p.ID), db.ProblemBookmark.UserID.Equals(userID)),
	).Exec(r.Context())

	if existing != nil {
		_, _ = h.client.ProblemBookmark.FindUnique(db.ProblemBookmark.ID.Equals(existing.ID)).Delete().Exec(r.Context())
		response.Success(w, http.StatusOK, "Bookmark removed", map[string]bool{"bookmarked": false})
		return
	}
	_, err = h.client.ProblemBookmark.CreateOne(
		db.ProblemBookmark.Problem.Link(db.Problem.ID.Equals(p.ID)),
		db.ProblemBookmark.User.Link(db.User.ID.Equals(userID)),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusCreated, "Problem bookmarked", map[string]bool{"bookmarked": true})
}

func (h *Handler) SaveNote(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	slug := chi.URLParam(r, "slug")
	p, err := h.client.Problem.FindUnique(db.Problem.Slug.Equals(slug)).Exec(r.Context())
	if err != nil || p == nil {
		errors.HandleError(w, errors.NewNotFoundError("problem not found"))
		return
	}

	var req NoteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid note JSON"))
		return
	}

	existing, _ := h.client.ProblemNote.FindUnique(
		db.ProblemNote.ProblemIDUserID(db.ProblemNote.ProblemID.Equals(p.ID), db.ProblemNote.UserID.Equals(userID)),
	).Exec(r.Context())

	if existing != nil {
		updated, err := h.client.ProblemNote.FindUnique(db.ProblemNote.ID.Equals(existing.ID)).Update(
			db.ProblemNote.Content.Set(req.Content),
		).Exec(r.Context())
		if err != nil {
			errors.HandleError(w, err)
			return
		}
		response.Success(w, http.StatusOK, "Note updated", updated)
		return
	}
	created, err := h.client.ProblemNote.CreateOne(
		db.ProblemNote.Problem.Link(db.Problem.ID.Equals(p.ID)),
		db.ProblemNote.User.Link(db.User.ID.Equals(userID)),
		db.ProblemNote.Content.Set(req.Content),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusCreated, "Note saved", created)
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Route("/problems", func(r chi.Router) {
		r.With(middleware.OptionalAuth(jwtSecret, jwtIssuer, jwtAudience)).Get("/", h.ListProblems)
		r.With(middleware.OptionalAuth(jwtSecret, jwtIssuer, jwtAudience)).Get("/{slug}", h.GetProblem)

		r.Group(func(r chi.Router) {
			r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
			r.Post("/{slug}/submit", h.SubmitSolution)
			r.Post("/{slug}/bookmark", h.ToggleBookmark)
			r.Put("/{slug}/note", h.SaveNote)
		})
	})
}
