package community

import (
	"encoding/json"
	"net/http"
	"strings"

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

func (h *Handler) GetLeaderboard(w http.ResponseWriter, r *http.Request) {
	period := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("period")))
	orderField := db.LeaderboardEntry.TotalXp.Order(db.SortOrderDesc)
	if period == "weekly" {
		orderField = db.LeaderboardEntry.WeeklyXp.Order(db.SortOrderDesc)
	} else if period == "monthly" {
		orderField = db.LeaderboardEntry.MonthlyXp.Order(db.SortOrderDesc)
	}

	entries, err := h.client.LeaderboardEntry.FindMany().OrderBy(orderField).Take(50).With(
		db.LeaderboardEntry.User.Fetch().With(db.User.Profile.Fetch()),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Leaderboard fetched", entries)
}

func (h *Handler) ListAchievements(w http.ResponseWriter, r *http.Request) {
	list, err := h.client.Achievement.FindMany().Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Achievements loaded", list)
}

func (h *Handler) ListDiscussions(w http.ResponseWriter, r *http.Request) {
	problemID := strings.TrimSpace(r.URL.Query().Get("problemId"))
	var filters []db.DiscussionWhereParam
	if problemID != "" {
		filters = append(filters, db.Discussion.ProblemID.Equals(problemID))
	}

	list, err := h.client.Discussion.FindMany(filters...).OrderBy(
		db.Discussion.CreatedAt.Order(db.SortOrderDesc),
	).With(
		db.Discussion.User.Fetch().With(db.User.Profile.Fetch()),
		db.Discussion.Comments.Fetch().OrderBy(db.Comment.CreatedAt.Order(db.SortOrderAsc)).With(
			db.Comment.User.Fetch(),
		),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Discussions fetched", list)
}

type CreateDiscussionRequest struct {
	Title          string   `json:"title"`
	Content        string   `json:"content"`
	ProblemID      *string  `json:"problemId,omitempty"`
	ArchitectureID *string  `json:"architectureId,omitempty"`
	Tags           []string `json:"tags,omitempty"`
}

func (h *Handler) CreateDiscussion(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	var req CreateDiscussionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Title) == "" || strings.TrimSpace(req.Content) == "" {
		errors.HandleError(w, errors.NewBadRequestError("title and content are required"))
		return
	}

	tagsJSON, _ := json.Marshal(req.Tags)
	params := []db.DiscussionSetParam{
		db.Discussion.Tags.Set(db.JSON(tagsJSON)),
	}
	if req.ProblemID != nil && *req.ProblemID != "" {
		params = append(params, db.Discussion.Problem.Link(db.Problem.ID.Equals(*req.ProblemID)))
	}
	if req.ArchitectureID != nil && *req.ArchitectureID != "" {
		params = append(params, db.Discussion.ArchitectureID.Set(*req.ArchitectureID))
	}

	created, err := h.client.Discussion.CreateOne(
		db.Discussion.User.Link(db.User.ID.Equals(userID)),
		db.Discussion.Title.Set(strings.TrimSpace(req.Title)),
		db.Discussion.Content.Set(strings.TrimSpace(req.Content)),
		params...,
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	full, _ := h.client.Discussion.FindUnique(db.Discussion.ID.Equals(created.ID)).With(db.Discussion.User.Fetch()).Exec(r.Context())
	response.Success(w, http.StatusCreated, "Discussion thread created", full)
}

type CommentRequest struct {
	Content  string  `json:"content"`
	ParentID *string `json:"parentId,omitempty"`
}

func (h *Handler) AddComment(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")
	var req CommentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Content) == "" {
		errors.HandleError(w, errors.NewBadRequestError("comment content is required"))
		return
	}

	var params []db.CommentSetParam
	if req.ParentID != nil && *req.ParentID != "" {
		params = append(params, db.Comment.ParentID.Set(*req.ParentID))
	}
	c, err := h.client.Comment.CreateOne(
		db.Comment.Discussion.Link(db.Discussion.ID.Equals(id)),
		db.Comment.User.Link(db.User.ID.Equals(userID)),
		db.Comment.Content.Set(strings.TrimSpace(req.Content)),
		params...,
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	full, _ := h.client.Comment.FindUnique(db.Comment.ID.Equals(c.ID)).With(db.Comment.User.Fetch()).Exec(r.Context())
	response.Success(w, http.StatusCreated, "Comment added", full)
}

func (h *Handler) ToggleUpvote(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")
	d, err := h.client.Discussion.FindUnique(db.Discussion.ID.Equals(id)).Exec(r.Context())
	if err != nil || d == nil {
		errors.HandleError(w, errors.NewNotFoundError("discussion not found"))
		return
	}

	existing, _ := h.client.DiscussionVote.FindUnique(
		db.DiscussionVote.DiscussionIDUserID(db.DiscussionVote.DiscussionID.Equals(id), db.DiscussionVote.UserID.Equals(userID)),
	).Exec(r.Context())

	if existing != nil {
		_, _ = h.client.DiscussionVote.FindUnique(db.DiscussionVote.ID.Equals(existing.ID)).Delete().Exec(r.Context())
		_, _ = h.client.Discussion.FindUnique(db.Discussion.ID.Equals(id)).Update(db.Discussion.Upvotes.Set(max0(d.Upvotes - 1))).Exec(r.Context())
		response.Success(w, http.StatusOK, "Upvote removed", map[string]interface{}{"upvoted": false, "upvotes": max0(d.Upvotes - 1)})
		return
	}
	_, _ = h.client.DiscussionVote.CreateOne(
		db.DiscussionVote.Discussion.Link(db.Discussion.ID.Equals(id)),
		db.DiscussionVote.User.Link(db.User.ID.Equals(userID)),
	).Exec(r.Context())
	_, _ = h.client.Discussion.FindUnique(db.Discussion.ID.Equals(id)).Update(db.Discussion.Upvotes.Set(d.Upvotes + 1)).Exec(r.Context())
	response.Success(w, http.StatusOK, "Upvoted", map[string]interface{}{"upvoted": true, "upvotes": d.Upvotes + 1})
}

func max0(v int) int {
	if v < 0 {
		return 0
	}
	return v
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Get("/leaderboard", h.GetLeaderboard)
	r.Get("/achievements", h.ListAchievements)

	r.Route("/discussions", func(r chi.Router) {
		r.Get("/", h.ListDiscussions)
		r.Group(func(r chi.Router) {
			r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
			r.Post("/", h.CreateDiscussion)
			r.Post("/{id}/comments", h.AddComment)
			r.Post("/{id}/upvote", h.ToggleUpvote)
		})
	})
}
