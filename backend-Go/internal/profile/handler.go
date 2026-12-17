package profile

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

type UpdateProfileRequest struct {
	Name               *string                `json:"name,omitempty"`
	Username           *string                `json:"username,omitempty"`
	AvatarURL          *string                `json:"avatarUrl,omitempty"`
	Bio                *string                `json:"bio,omitempty"`
	Title              *string                `json:"title,omitempty"`
	Company            *string                `json:"company,omitempty"`
	ExperienceLevel    *string                `json:"experienceLevel,omitempty"`
	Skills             []string               `json:"skills,omitempty"`
	LearningGoals      []string               `json:"learningGoals,omitempty"`
	IsPublic           *bool                  `json:"isPublic,omitempty"`
	DailyGoalMinutes   *int                   `json:"dailyGoalMinutes,omitempty"`
	WeeklyGoalProblems *int                   `json:"weeklyGoalProblems,omitempty"`
	NotificationPrefs  map[string]interface{} `json:"notificationPrefs,omitempty"`
}

func (h *Handler) GetMyProfile(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}

	u, err := h.client.User.FindUnique(db.User.ID.Equals(userID)).With(
		db.User.Profile.Fetch(),
		db.User.UserAchievements.Fetch().With(db.UserAchievement.Achievement.Fetch()),
		db.User.LeaderboardEntry.Fetch(),
	).Exec(r.Context())
	if err != nil || u == nil {
		errors.HandleError(w, errors.NewNotFoundError("user not found"))
		return
	}
	response.Success(w, http.StatusOK, "Profile loaded", u)
}

func (h *Handler) UpdateMyProfile(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}

	var req UpdateProfileRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid profile payload"))
		return
	}

	if req.Name != nil {
		_, _ = h.client.User.FindUnique(db.User.ID.Equals(userID)).Update(
			db.User.Name.Set(strings.TrimSpace(*req.Name)),
		).Exec(r.Context())
	}

	var params []db.UserProfileSetParam
	if req.Username != nil && strings.TrimSpace(*req.Username) != "" {
		params = append(params, db.UserProfile.Username.Set(strings.ToLower(strings.TrimSpace(*req.Username))))
	}
	if req.AvatarURL != nil {
		params = append(params, db.UserProfile.AvatarURL.Set(*req.AvatarURL))
	}
	if req.Bio != nil {
		params = append(params, db.UserProfile.Bio.Set(*req.Bio))
	}
	if req.Title != nil {
		params = append(params, db.UserProfile.Title.Set(*req.Title))
	}
	if req.Company != nil {
		params = append(params, db.UserProfile.Company.Set(*req.Company))
	}
	if req.ExperienceLevel != nil {
		params = append(params, db.UserProfile.ExperienceLevel.Set(*req.ExperienceLevel))
	}
	if req.Skills != nil {
		b, _ := json.Marshal(req.Skills)
		params = append(params, db.UserProfile.Skills.Set(db.JSON(b)))
	}
	if req.LearningGoals != nil {
		b, _ := json.Marshal(req.LearningGoals)
		params = append(params, db.UserProfile.LearningGoals.Set(db.JSON(b)))
	}
	if req.IsPublic != nil {
		params = append(params, db.UserProfile.IsPublic.Set(*req.IsPublic))
	}
	if req.DailyGoalMinutes != nil {
		params = append(params, db.UserProfile.DailyGoalMinutes.Set(*req.DailyGoalMinutes))
	}
	if req.WeeklyGoalProblems != nil {
		params = append(params, db.UserProfile.WeeklyGoalProblems.Set(*req.WeeklyGoalProblems))
	}
	if req.NotificationPrefs != nil {
		b, _ := json.Marshal(req.NotificationPrefs)
		params = append(params, db.UserProfile.NotificationPrefs.Set(db.JSON(b)))
	}

	prof, err := h.client.UserProfile.FindUnique(db.UserProfile.UserID.Equals(userID)).Update(params...).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Profile updated", prof)
}

func (h *Handler) GetPublicProfile(w http.ResponseWriter, r *http.Request) {
	username := strings.ToLower(strings.TrimSpace(chi.URLParam(r, "username")))
	prof, err := h.client.UserProfile.FindUnique(db.UserProfile.Username.Equals(username)).With(
		db.UserProfile.User.Fetch().With(
			db.User.UserAchievements.Fetch().With(db.UserAchievement.Achievement.Fetch()),
			db.User.Architectures.Fetch(db.Architecture.IsPublic.Equals(true)),
			db.User.LeaderboardEntry.Fetch(),
		),
	).Exec(r.Context())
	if err != nil || prof == nil {
		errors.HandleError(w, errors.NewNotFoundError("engineer profile not found"))
		return
	}
	if !prof.IsPublic {
		errors.HandleError(w, errors.NewForbiddenError("this profile is set to private"))
		return
	}
	response.Success(w, http.StatusOK, "Public profile loaded", prof)
}

func (h *Handler) ListNotifications(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	items, err := h.client.Notification.FindMany(
		db.Notification.UserID.Equals(userID),
	).OrderBy(db.Notification.CreatedAt.Order(db.SortOrderDesc)).Take(30).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Notifications loaded", items)
}

func (h *Handler) MarkNotificationsRead(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	_, err := h.client.Notification.FindMany(
		db.Notification.UserID.Equals(userID),
		db.Notification.Read.Equals(false),
	).Update(db.Notification.Read.Set(true)).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Notifications marked as read", nil)
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Get("/profiles/{username}", h.GetPublicProfile)

	r.Route("/profile", func(r chi.Router) {
		r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
		r.Get("/me", h.GetMyProfile)
		r.Patch("/me", h.UpdateMyProfile)
		r.Get("/notifications", h.ListNotifications)
		r.Post("/notifications/read-all", h.MarkNotificationsRead)
	})
}
