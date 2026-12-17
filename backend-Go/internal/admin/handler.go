package admin

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/user"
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

func (h *Handler) recordAudit(ctx context.Context, actorID, action, entityType, entityID string, details interface{}) {
	b, _ := json.Marshal(details)
	var params []db.AuditLogSetParam
	if actorID != "" {
		params = append(params, db.AuditLog.Actor.Link(db.User.ID.Equals(actorID)))
	}
	if entityID != "" {
		params = append(params, db.AuditLog.EntityID.Set(entityID))
	}
	params = append(params, db.AuditLog.Details.Set(db.JSON(b)))
	_, _ = h.client.AuditLog.CreateOne(
		db.AuditLog.Action.Set(action),
		db.AuditLog.EntityType.Set(entityType),
		params...,
	).Exec(ctx)
}

func (h *Handler) GetOverview(w http.ResponseWriter, r *http.Request) {
	users, _ := h.client.User.FindMany().Exec(r.Context())
	courses, _ := h.client.Course.FindMany().Exec(r.Context())
	problems, _ := h.client.Problem.FindMany().Exec(r.Context())
	submissions, _ := h.client.ProblemSubmission.FindMany().Exec(r.Context())
	incidents, _ := h.client.Incident.FindMany().Exec(r.Context())
	enrollments, _ := h.client.Enrollment.FindMany().Exec(r.Context())
	payments, _ := h.client.Payment.FindMany(db.Payment.Status.Equals(db.PaymentStatusSucceeded)).Exec(r.Context())
	aiLogs, _ := h.client.AIUsageLog.FindMany().OrderBy(db.AIUsageLog.CreatedAt.Order(db.SortOrderDesc)).Take(25).Exec(r.Context())
	audits, _ := h.client.AuditLog.FindMany().OrderBy(db.AuditLog.CreatedAt.Order(db.SortOrderDesc)).Take(30).With(
		db.AuditLog.Actor.Fetch(),
	).Exec(r.Context())

	activeUsers := 0
	premiumUsers := 0
	roleBreakdown := map[string]int{
		"USER": 0, "PREMIUM_USER": 0, "INSTRUCTOR": 0, "ADMIN": 0, "SUPER_ADMIN": 0,
	}
	for _, u := range users {
		if u.Status == db.UserStatusActive {
			activeUsers++
		}
		if u.Role == db.RolePremiumUser {
			premiumUsers++
		}
		roleBreakdown[string(u.Role)]++
	}

	completedCourses := 0
	for _, e := range enrollments {
		if _, ok := e.CompletedAt(); ok {
			completedCourses++
		}
	}
	completionRate := 0.0
	if len(enrollments) > 0 {
		completionRate = float64(completedCourses) * 100.0 / float64(len(enrollments))
	}

	revenueCents := 0
	for _, p := range payments {
		revenueCents += p.AmountCents
	}

	// Build 7-day growth series
	now := time.Now().UTC()
	growth := make([]map[string]interface{}, 7)
	for i := 6; i >= 0; i-- {
		d := now.AddDate(0, 0, -i)
		key := d.Format("2006-01-02")
		newUsers := 0
		newSubs := 0
		for _, u := range users {
			if u.CreatedAt.Format("2006-01-02") == key {
				newUsers++
			}
		}
		for _, s := range submissions {
			if s.CreatedAt.Format("2006-01-02") == key {
				newSubs++
			}
		}
		growth[6-i] = map[string]interface{}{
			"date":        d.Format("Jan 02"),
			"users":       newUsers,
			"submissions": newSubs,
		}
	}

	response.Success(w, http.StatusOK, "Admin analytics loaded", map[string]interface{}{
		"metrics": map[string]interface{}{
			"totalUsers":           len(users),
			"activeUsers":          activeUsers,
			"premiumUsers":         premiumUsers,
			"totalCourses":         len(courses),
			"totalProblems":        len(problems),
			"totalIncidents":       len(incidents),
			"totalSubmissions":     len(submissions),
			"courseCompletionRate": completionRate,
			"revenueUsd":           float64(revenueCents) / 100.0,
		},
		"roleBreakdown":   roleBreakdown,
		"growthSeries":    growth,
		"recentAuditLogs": audits,
		"aiUsageLogs":     aiLogs,
	})
}

// --- RBAC Management ---

func (h *Handler) GetRBACMatrix(w http.ResponseWriter, r *http.Request) {
	permissions, err := h.client.Permission.FindMany().OrderBy(db.Permission.Key.Order(db.SortOrderAsc)).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	mappings, err := h.client.RolePermission.FindMany().With(db.RolePermission.Permission.Fetch()).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	users, _ := h.client.User.FindMany().Exec(r.Context())
	roleCounts := map[string]int{
		"USER": 0, "PREMIUM_USER": 0, "INSTRUCTOR": 0, "ADMIN": 0, "SUPER_ADMIN": 0,
	}
	for _, u := range users {
		roleCounts[string(u.Role)]++
	}

	matrix := map[string][]string{
		"USER": {}, "PREMIUM_USER": {}, "INSTRUCTOR": {}, "ADMIN": {}, "SUPER_ADMIN": {},
	}
	for _, m := range mappings {
		rKey := string(m.Role)
		matrix[rKey] = append(matrix[rKey], m.Permission().Key)
	}

	response.Success(w, http.StatusOK, "RBAC matrix loaded", map[string]interface{}{
		"roles":       []string{"USER", "PREMIUM_USER", "INSTRUCTOR", "ADMIN", "SUPER_ADMIN"},
		"permissions": permissions,
		"matrix":      matrix,
		"roleCounts":  roleCounts,
	})
}

type CreatePermissionRequest struct {
	Key         string `json:"key"`
	Description string `json:"description"`
}

func (h *Handler) CreatePermission(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	var req CreatePermissionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Key) == "" {
		errors.HandleError(w, errors.NewBadRequestError("permission key and description are required"))
		return
	}
	key := strings.ToLower(strings.TrimSpace(req.Key))
	p, err := h.client.Permission.CreateOne(
		db.Permission.Key.Set(key),
		db.Permission.Description.Set(strings.TrimSpace(req.Description)),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "RBAC_PERMISSION_CREATED", "Permission", p.ID, req)
	response.Success(w, http.StatusCreated, "Permission created", p)
}

type UpdateRolePermissionsRequest struct {
	PermissionKeys []string `json:"permissionKeys"`
}

func (h *Handler) UpdateRolePermissions(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	actorRole, _ := middleware.GetUserRole(r.Context())
	targetRole := strings.ToUpper(strings.TrimSpace(chi.URLParam(r, "role")))
	if !user.IsValidRole(targetRole) {
		errors.HandleError(w, errors.NewBadRequestError("invalid role"))
		return
	}
	if (targetRole == "SUPER_ADMIN" || targetRole == "ADMIN") && actorRole != "SUPER_ADMIN" {
		errors.HandleError(w, errors.NewForbiddenError("only SUPER_ADMIN can modify ADMIN or SUPER_ADMIN permissions"))
		return
	}

	var req UpdateRolePermissionsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid JSON"))
		return
	}

	allPerms, err := h.client.Permission.FindMany().Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	permIDByKey := make(map[string]string, len(allPerms))
	for _, p := range allPerms {
		permIDByKey[p.Key] = p.ID
	}

	_, _ = h.client.RolePermission.FindMany(db.RolePermission.Role.Equals(db.Role(targetRole))).Delete().Exec(r.Context())
	for _, k := range req.PermissionKeys {
		if pid, ok := permIDByKey[k]; ok {
			_, _ = h.client.RolePermission.CreateOne(
				db.RolePermission.Role.Set(db.Role(targetRole)),
				db.RolePermission.Permission.Link(db.Permission.ID.Equals(pid)),
			).Exec(r.Context())
		}
	}

	h.recordAudit(r.Context(), actorID, "RBAC_ROLE_PERMISSIONS_UPDATED", "Role", targetRole, req.PermissionKeys)
	response.Success(w, http.StatusOK, "Role permissions updated", map[string]interface{}{
		"role":           targetRole,
		"permissionKeys": req.PermissionKeys,
	})
}

// --- User Management ---

func (h *Handler) ListUsers(w http.ResponseWriter, r *http.Request) {
	q := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))
	role := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("role")))
	status := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("status")))

	users, err := h.client.User.FindMany().OrderBy(db.User.CreatedAt.Order(db.SortOrderDesc)).With(
		db.User.Profile.Fetch(),
		db.User.Subscriptions.Fetch(),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	out := make([]map[string]interface{}, 0)
	for _, u := range users {
		if role != "" && role != "ALL" && string(u.Role) != role {
			continue
		}
		if status != "" && status != "ALL" && string(u.Status) != status {
			continue
		}
		name, _ := u.Name()
		if q != "" && !strings.Contains(strings.ToLower(u.Email+" "+name), q) {
			continue
		}
		xp := 0
		if prof, ok := u.Profile(); ok && prof != nil {
			xp = prof.Xp
		}
		plan := "FREE"
		for _, sub := range u.Subscriptions() {
			if sub.Status == db.SubscriptionStatusActive {
				plan = sub.Plan
			}
		}
		out = append(out, map[string]interface{}{
			"id":            u.ID,
			"email":         u.Email,
			"name":          name,
			"role":          u.Role,
			"status":        u.Status,
			"emailVerified": u.EmailVerified,
			"xp":            xp,
			"plan":          plan,
			"createdAt":     u.CreatedAt,
		})
	}
	response.Success(w, http.StatusOK, "Admin users list fetched", out)
}

func (h *Handler) GetUserActivity(w http.ResponseWriter, r *http.Request) {
	targetID := chi.URLParam(r, "id")
	u, err := h.client.User.FindUnique(db.User.ID.Equals(targetID)).With(
		db.User.Profile.Fetch(),
		db.User.Enrollments.Fetch().With(db.Enrollment.Course.Fetch()),
		db.User.ProblemSubmissions.Fetch().OrderBy(db.ProblemSubmission.CreatedAt.Order(db.SortOrderDesc)).Take(10).With(db.ProblemSubmission.Problem.Fetch()),
		db.User.IncidentEvaluations.Fetch().OrderBy(db.IncidentEvaluation.CreatedAt.Order(db.SortOrderDesc)).Take(10).With(db.IncidentEvaluation.Incident.Fetch()),
		db.User.Subscriptions.Fetch(),
	).Exec(r.Context())
	if err != nil || u == nil {
		errors.HandleError(w, errors.NewNotFoundError("user not found"))
		return
	}
	response.Success(w, http.StatusOK, "User activity loaded", u)
}

type AdminUpdateUserRequest struct {
	Role   *string `json:"role,omitempty"`
	Status *string `json:"status,omitempty"`
}

func (h *Handler) UpdateUser(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	actorRole, _ := middleware.GetUserRole(r.Context())
	targetID := chi.URLParam(r, "id")

	var req AdminUpdateUserRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid JSON"))
		return
	}

	var params []db.UserSetParam
	if req.Role != nil {
		roleUpper := strings.ToUpper(strings.TrimSpace(*req.Role))
		if !user.IsValidRole(roleUpper) {
			errors.HandleError(w, errors.NewBadRequestError("invalid role"))
			return
		}
		if roleUpper == "SUPER_ADMIN" && actorRole != "SUPER_ADMIN" {
			errors.HandleError(w, errors.NewForbiddenError("only SUPER_ADMIN can assign SUPER_ADMIN"))
			return
		}
		params = append(params, db.User.Role.Set(db.Role(roleUpper)))
	}
	if req.Status != nil {
		st := strings.ToUpper(strings.TrimSpace(*req.Status))
		params = append(params, db.User.Status.Set(db.UserStatus(st)))
	}
	if len(params) == 0 {
		errors.HandleError(w, errors.NewBadRequestError("nothing to update"))
		return
	}

	updated, err := h.client.User.FindUnique(db.User.ID.Equals(targetID)).Update(params...).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "USER_UPDATED", "User", targetID, req)
	response.Success(w, http.StatusOK, "User updated", user.ToUserResponse(updated))
}

type AdminSubscriptionRequest struct {
	Plan         string `json:"plan"` // FREE, PRO, TEAM
	BillingCycle string `json:"billingCycle"`
	AmountCents  int    `json:"amountCents"`
}

func (h *Handler) ManageSubscription(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	targetID := chi.URLParam(r, "id")
	var req AdminSubscriptionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid subscription JSON"))
		return
	}
	plan := strings.ToUpper(strings.TrimSpace(req.Plan))
	if plan == "" {
		plan = "PRO"
	}
	cycle := strings.ToUpper(strings.TrimSpace(req.BillingCycle))
	if cycle == "" {
		cycle = "MONTHLY"
	}

	// Cancel previous active subscriptions
	_, _ = h.client.Subscription.FindMany(
		db.Subscription.UserID.Equals(targetID),
		db.Subscription.Status.Equals(db.SubscriptionStatusActive),
	).Update(db.Subscription.Status.Set(db.SubscriptionStatusCancelled)).Exec(r.Context())

	if plan != "FREE" {
		amount := req.AmountCents
		if amount <= 0 {
			if plan == "TEAM" {
				amount = 7900
			} else {
				amount = 2900
			}
		}
		_, _ = h.client.Subscription.CreateOne(
			db.Subscription.User.Link(db.User.ID.Equals(targetID)),
			db.Subscription.CurrentPeriodEnd.Set(time.Now().UTC().AddDate(0, 1, 0)),
			db.Subscription.Plan.Set(plan),
			db.Subscription.BillingCycle.Set(cycle),
			db.Subscription.AmountCents.Set(amount),
		).Exec(r.Context())
		_, _ = h.client.Payment.CreateOne(
			db.Payment.User.Link(db.User.ID.Equals(targetID)),
			db.Payment.AmountCents.Set(amount),
			db.Payment.Description.Set("Admin granted "+plan+" ("+cycle+")"),
		).Exec(r.Context())

		u, _ := h.client.User.FindUnique(db.User.ID.Equals(targetID)).Exec(r.Context())
		if u != nil && u.Role == db.RoleUser {
			_, _ = h.client.User.FindUnique(db.User.ID.Equals(targetID)).Update(db.User.Role.Set(db.RolePremiumUser)).Exec(r.Context())
		}
	} else {
		u, _ := h.client.User.FindUnique(db.User.ID.Equals(targetID)).Exec(r.Context())
		if u != nil && u.Role == db.RolePremiumUser {
			_, _ = h.client.User.FindUnique(db.User.ID.Equals(targetID)).Update(db.User.Role.Set(db.RoleUser)).Exec(r.Context())
		}
	}

	h.recordAudit(r.Context(), actorID, "SUBSCRIPTION_UPDATED", "User", targetID, req)
	response.Success(w, http.StatusOK, "Subscription updated", map[string]string{"plan": plan})
}

// --- Problem Management ---

type AdminProblemRequest struct {
	Slug        string `json:"slug"`
	Title       string `json:"title"`
	Kind        string `json:"kind"`
	Difficulty  string `json:"difficulty"`
	Category    string `json:"category"`
	Summary     string `json:"summary"`
	Description string `json:"description"`
	Editorial   string `json:"editorial"`
	XpReward    int    `json:"xpReward"`
	IsPublished *bool  `json:"isPublished,omitempty"`
}

func (h *Handler) CreateProblem(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	var req AdminProblemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Title) == "" {
		errors.HandleError(w, errors.NewBadRequestError("title is required"))
		return
	}
	if req.Slug == "" {
		req.Slug = strings.ToLower(strings.ReplaceAll(strings.TrimSpace(req.Title), " ", "-"))
	}
	if req.Kind == "" {
		req.Kind = "HLD"
	}
	if req.Difficulty == "" {
		req.Difficulty = "MEDIUM"
	}
	if req.XpReward <= 0 {
		req.XpReward = 150
	}

	p, err := h.client.Problem.CreateOne(
		db.Problem.Slug.Set(req.Slug),
		db.Problem.Title.Set(req.Title),
		db.Problem.Category.Set(req.Category),
		db.Problem.Summary.Set(req.Summary),
		db.Problem.Description.Set(req.Description),
		db.Problem.Editorial.Set(req.Editorial),
		db.Problem.Kind.Set(db.ProblemKind(strings.ToUpper(req.Kind))),
		db.Problem.Difficulty.Set(db.Difficulty(strings.ToUpper(req.Difficulty))),
		db.Problem.XpReward.Set(req.XpReward),
		db.Problem.IsDemo.Set(false),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "PROBLEM_CREATED", "Problem", p.ID, req)
	response.Success(w, http.StatusCreated, "Problem created", p)
}

func (h *Handler) UpdateProblem(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	id := chi.URLParam(r, "id")
	var req AdminProblemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid JSON"))
		return
	}
	var params []db.ProblemSetParam
	if strings.TrimSpace(req.Title) != "" {
		params = append(params, db.Problem.Title.Set(req.Title))
	}
	if strings.TrimSpace(req.Category) != "" {
		params = append(params, db.Problem.Category.Set(req.Category))
	}
	if strings.TrimSpace(req.Difficulty) != "" {
		params = append(params, db.Problem.Difficulty.Set(db.Difficulty(strings.ToUpper(req.Difficulty))))
	}
	if strings.TrimSpace(req.Summary) != "" {
		params = append(params, db.Problem.Summary.Set(req.Summary))
	}
	if strings.TrimSpace(req.Description) != "" {
		params = append(params, db.Problem.Description.Set(req.Description))
	}
	if req.XpReward > 0 {
		params = append(params, db.Problem.XpReward.Set(req.XpReward))
	}
	if req.IsPublished != nil {
		params = append(params, db.Problem.IsPublished.Set(*req.IsPublished))
	}
	updated, err := h.client.Problem.FindUnique(db.Problem.ID.Equals(id)).Update(params...).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "PROBLEM_UPDATED", "Problem", id, req)
	response.Success(w, http.StatusOK, "Problem updated", updated)
}

func (h *Handler) ToggleProblemPublish(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	id := chi.URLParam(r, "id")
	p, err := h.client.Problem.FindUnique(db.Problem.ID.Equals(id)).Exec(r.Context())
	if err != nil || p == nil {
		errors.HandleError(w, errors.NewNotFoundError("problem not found"))
		return
	}
	updated, err := h.client.Problem.FindUnique(db.Problem.ID.Equals(id)).Update(
		db.Problem.IsPublished.Set(!p.IsPublished),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "PROBLEM_TOGGLED", "Problem", id, map[string]bool{"isPublished": updated.IsPublished})
	response.Success(w, http.StatusOK, "Problem publish state updated", updated)
}

// --- Course Management ---

type AdminCourseRequest struct {
	Title          string  `json:"title"`
	Subtitle       string  `json:"subtitle"`
	Description    string  `json:"description"`
	Category       string  `json:"category"`
	Difficulty     string  `json:"difficulty"`
	LearningPath   string  `json:"learningPath"`
	EstimatedHours float64 `json:"estimatedHours"`
	IsPremium      bool    `json:"isPremium"`
	IsPublished    *bool   `json:"isPublished,omitempty"`
}

func (h *Handler) CreateCourse(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	var req AdminCourseRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Title) == "" {
		errors.HandleError(w, errors.NewBadRequestError("title is required"))
		return
	}
	slug := strings.ToLower(strings.ReplaceAll(strings.TrimSpace(req.Title), " ", "-"))
	if req.Difficulty == "" {
		req.Difficulty = "MEDIUM"
	}
	if req.EstimatedHours <= 0 {
		req.EstimatedHours = 8
	}
	c, err := h.client.Course.CreateOne(
		db.Course.Slug.Set(slug),
		db.Course.Title.Set(req.Title),
		db.Course.Subtitle.Set(req.Subtitle),
		db.Course.Description.Set(req.Description),
		db.Course.Category.Set(req.Category),
		db.Course.Instructor.Link(db.User.ID.Equals(actorID)),
		db.Course.Difficulty.Set(db.Difficulty(strings.ToUpper(req.Difficulty))),
		db.Course.EstimatedHours.Set(req.EstimatedHours),
		db.Course.IsPremium.Set(req.IsPremium),
		db.Course.IsDemo.Set(false),
		db.Course.LearningPath.Set(req.LearningPath),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "COURSE_CREATED", "Course", c.ID, req)
	response.Success(w, http.StatusCreated, "Course created", c)
}

func (h *Handler) ToggleCoursePublish(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	id := chi.URLParam(r, "id")
	c, err := h.client.Course.FindUnique(db.Course.ID.Equals(id)).Exec(r.Context())
	if err != nil || c == nil {
		errors.HandleError(w, errors.NewNotFoundError("course not found"))
		return
	}
	updated, err := h.client.Course.FindUnique(db.Course.ID.Equals(id)).Update(
		db.Course.IsPublished.Set(!c.IsPublished),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "COURSE_TOGGLED", "Course", id, map[string]bool{"isPublished": updated.IsPublished})
	response.Success(w, http.StatusOK, "Course publish state updated", updated)
}

// --- Incident Management ---

type AdminIncidentRequest struct {
	Title           string   `json:"title"`
	Category        string   `json:"category"`
	Difficulty      string   `json:"difficulty"`
	Summary         string   `json:"summary"`
	ScenarioContext string   `json:"scenarioContext"`
	FaultType       string   `json:"faultType"`
	BaseRPS         float64  `json:"baseRps"`
	PeakRPS         float64  `json:"peakRps"`
	ExpectedRoot    string   `json:"expectedRootCause"`
	EffectiveAction []string `json:"effectiveActions"`
	XpReward        int      `json:"xpReward"`
}

func (h *Handler) CreateIncident(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	var req AdminIncidentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Title) == "" {
		errors.HandleError(w, errors.NewBadRequestError("title is required"))
		return
	}
	slug := strings.ToLower(strings.ReplaceAll(strings.TrimSpace(req.Title), " ", "-"))
	if req.Difficulty == "" {
		req.Difficulty = "MEDIUM"
	}
	if req.FaultType == "" {
		req.FaultType = "db_overload"
	}
	if req.BaseRPS <= 0 {
		req.BaseRPS = 4500
	}
	if req.PeakRPS <= 0 {
		req.PeakRPS = 14000
	}
	if req.XpReward <= 0 {
		req.XpReward = 200
	}
	if len(req.EffectiveAction) == 0 {
		req.EffectiveAction = []string{"introduce_cache", "add_read_replica"}
	}

	rulesJSON, _ := json.Marshal(map[string]interface{}{
		"faultType":         req.FaultType,
		"baseRps":           req.BaseRPS,
		"peakRps":           req.PeakRPS,
		"targetComponent":   "app-server",
		"effectiveActions":  req.EffectiveAction,
		"expectedRootCause": req.ExpectedRoot,
		"rootCauseKeywords": []string{"cache", "pool", "scale", "replica"},
	})
	archJSON, _ := json.Marshal(map[string]interface{}{
		"nodes": []map[string]interface{}{
			{"id": "gateway", "label": "API Gateway", "type": "api-gateway"},
			{"id": "app", "label": "App Cluster", "type": "app-server"},
			{"id": "db", "label": "PostgreSQL", "type": "postgresql"},
		},
	})
	actionsJSON, _ := json.Marshal([]map[string]string{
		{"id": "introduce_cache", "label": "Introduce Redis Cache", "desc": "Offload hot reads to Redis.", "category": "Caching"},
		{"id": "add_read_replica", "label": "Add DB Read Replica", "desc": "Route read queries to replica.", "category": "Database"},
		{"id": "scale_compute", "label": "Scale App Servers", "desc": "Horizontally scale compute pods.", "category": "Compute"},
		{"id": "enable_rate_limiter", "label": "Enable Rate Limiter", "desc": "Throttle abusive bursts at gateway.", "category": "Traffic"},
	})
	failJSON, _ := json.Marshal(map[string]string{"faultType": req.FaultType})
	expJSON, _ := json.Marshal(req.EffectiveAction)
	rubJSON, _ := json.Marshal([]string{"Root cause (25%)", "Solution (35%)", "Performance (25%)", "Cost (15%)"})

	inc, err := h.client.Incident.CreateOne(
		db.Incident.Slug.Set(slug),
		db.Incident.Title.Set(req.Title),
		db.Incident.Category.Set(req.Category),
		db.Incident.Summary.Set(req.Summary),
		db.Incident.ScenarioContext.Set(req.ScenarioContext),
		db.Incident.InitialArchitecture.Set(db.JSON(archJSON)),
		db.Incident.FailureConditions.Set(db.JSON(failJSON)),
		db.Incident.SimulationRules.Set(db.JSON(rulesJSON)),
		db.Incident.AvailableActions.Set(db.JSON(actionsJSON)),
		db.Incident.ExpectedSolutions.Set(db.JSON(expJSON)),
		db.Incident.EvaluationRubric.Set(db.JSON(rubJSON)),
		db.Incident.Difficulty.Set(db.Difficulty(strings.ToUpper(req.Difficulty))),
		db.Incident.XpReward.Set(req.XpReward),
		db.Incident.IsDemo.Set(false),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "INCIDENT_CREATED", "Incident", inc.ID, req)
	response.Success(w, http.StatusCreated, "Incident scenario created", inc)
}

func (h *Handler) ToggleIncidentPublish(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	id := chi.URLParam(r, "id")
	inc, err := h.client.Incident.FindUnique(db.Incident.ID.Equals(id)).Exec(r.Context())
	if err != nil || inc == nil {
		errors.HandleError(w, errors.NewNotFoundError("incident not found"))
		return
	}
	updated, err := h.client.Incident.FindUnique(db.Incident.ID.Equals(id)).Update(
		db.Incident.IsPublished.Set(!inc.IsPublished),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "INCIDENT_TOGGLED", "Incident", id, map[string]bool{"isPublished": updated.IsPublished})
	response.Success(w, http.StatusOK, "Incident publish state updated", updated)
}

// --- Content, Billing, Tickets, Coupons, Announcements, AI ---

func (h *Handler) ListAllContent(w http.ResponseWriter, r *http.Request) {
	courses, _ := h.client.Course.FindMany().OrderBy(db.Course.CreatedAt.Order(db.SortOrderDesc)).With(db.Course.Instructor.Fetch()).Exec(r.Context())
	problems, _ := h.client.Problem.FindMany().OrderBy(db.Problem.CreatedAt.Order(db.SortOrderDesc)).Exec(r.Context())
	incidents, _ := h.client.Incident.FindMany().OrderBy(db.Incident.CreatedAt.Order(db.SortOrderDesc)).Exec(r.Context())
	coupons, _ := h.client.Coupon.FindMany().OrderBy(db.Coupon.CreatedAt.Order(db.SortOrderDesc)).Exec(r.Context())
	announcements, _ := h.client.Announcement.FindMany().OrderBy(db.Announcement.CreatedAt.Order(db.SortOrderDesc)).Exec(r.Context())
	tickets, _ := h.client.SupportTicket.FindMany().OrderBy(db.SupportTicket.CreatedAt.Order(db.SortOrderDesc)).With(db.SupportTicket.User.Fetch()).Exec(r.Context())
	aiConfigs, _ := h.client.AIConfig.FindMany().Exec(r.Context())
	payments, _ := h.client.Payment.FindMany().OrderBy(db.Payment.CreatedAt.Order(db.SortOrderDesc)).Take(25).With(db.Payment.User.Fetch()).Exec(r.Context())
	subscriptions, _ := h.client.Subscription.FindMany().OrderBy(db.Subscription.CreatedAt.Order(db.SortOrderDesc)).Take(25).With(db.Subscription.User.Fetch()).Exec(r.Context())

	response.Success(w, http.StatusOK, "Admin content loaded", map[string]interface{}{
		"courses":       courses,
		"problems":      problems,
		"incidents":     incidents,
		"coupons":       coupons,
		"announcements": announcements,
		"tickets":       tickets,
		"aiConfigs":     aiConfigs,
		"payments":      payments,
		"subscriptions": subscriptions,
	})
}

type CouponRequest struct {
	Code        string `json:"code"`
	DiscountPct int    `json:"discountPct"`
	MaxUses     int    `json:"maxUses"`
}

func (h *Handler) CreateCoupon(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	var req CouponRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Code) == "" {
		errors.HandleError(w, errors.NewBadRequestError("code and discountPct are required"))
		return
	}
	if req.MaxUses <= 0 {
		req.MaxUses = 100
	}
	c, err := h.client.Coupon.CreateOne(
		db.Coupon.Code.Set(strings.ToUpper(strings.TrimSpace(req.Code))),
		db.Coupon.DiscountPct.Set(req.DiscountPct),
		db.Coupon.MaxUses.Set(req.MaxUses),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "COUPON_CREATED", "Coupon", c.ID, req)
	response.Success(w, http.StatusCreated, "Coupon created", c)
}

func (h *Handler) ToggleCoupon(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	id := chi.URLParam(r, "id")
	c, err := h.client.Coupon.FindUnique(db.Coupon.ID.Equals(id)).Exec(r.Context())
	if err != nil || c == nil {
		errors.HandleError(w, errors.NewNotFoundError("coupon not found"))
		return
	}
	updated, err := h.client.Coupon.FindUnique(db.Coupon.ID.Equals(id)).Update(
		db.Coupon.IsActive.Set(!c.IsActive),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "COUPON_TOGGLED", "Coupon", id, map[string]bool{"isActive": updated.IsActive})
	response.Success(w, http.StatusOK, "Coupon toggled", updated)
}

type AnnouncementRequest struct {
	Title    string `json:"title"`
	Message  string `json:"message"`
	Severity string `json:"severity"`
}

func (h *Handler) CreateAnnouncement(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	var req AnnouncementRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Title) == "" {
		errors.HandleError(w, errors.NewBadRequestError("title and message are required"))
		return
	}
	if req.Severity == "" {
		req.Severity = "INFO"
	}
	a, err := h.client.Announcement.CreateOne(
		db.Announcement.Title.Set(req.Title),
		db.Announcement.Message.Set(req.Message),
		db.Announcement.Severity.Set(req.Severity),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "ANNOUNCEMENT_CREATED", "Announcement", a.ID, req)
	response.Success(w, http.StatusCreated, "Announcement published", a)
}

func (h *Handler) ToggleAnnouncement(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	id := chi.URLParam(r, "id")
	a, err := h.client.Announcement.FindUnique(db.Announcement.ID.Equals(id)).Exec(r.Context())
	if err != nil || a == nil {
		errors.HandleError(w, errors.NewNotFoundError("announcement not found"))
		return
	}
	updated, err := h.client.Announcement.FindUnique(db.Announcement.ID.Equals(id)).Update(
		db.Announcement.IsActive.Set(!a.IsActive),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "ANNOUNCEMENT_TOGGLED", "Announcement", id, map[string]bool{"isActive": updated.IsActive})
	response.Success(w, http.StatusOK, "Announcement toggled", updated)
}

type UpdateTicketRequest struct {
	Status    string `json:"status"`
	AdminNote string `json:"adminNote"`
}

func (h *Handler) UpdateTicket(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	id := chi.URLParam(r, "id")
	var req UpdateTicketRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid JSON"))
		return
	}
	var params []db.SupportTicketSetParam
	if req.Status != "" {
		params = append(params, db.SupportTicket.Status.Set(db.TicketStatus(strings.ToUpper(req.Status))))
	}
	if req.AdminNote != "" {
		params = append(params, db.SupportTicket.AdminNote.Set(req.AdminNote))
	}
	updated, err := h.client.SupportTicket.FindUnique(db.SupportTicket.ID.Equals(id)).Update(params...).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "TICKET_UPDATED", "SupportTicket", id, req)
	response.Success(w, http.StatusOK, "Ticket updated", updated)
}

type AIConfigUpdateRequest struct {
	Provider         string `json:"provider"`
	ModelName        string `json:"modelName"`
	SystemPrompt     string `json:"systemPrompt"`
	DailyLimitPerUsr int    `json:"dailyLimitPerUsr"`
	IsEnabled        bool   `json:"isEnabled"`
}

func (h *Handler) UpdateAIConfig(w http.ResponseWriter, r *http.Request) {
	actorID, _ := middleware.GetUserID(r.Context())
	key := chi.URLParam(r, "key")
	var req AIConfigUpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid payload"))
		return
	}
	updated, err := h.client.AIConfig.FindUnique(db.AIConfig.Key.Equals(key)).Update(
		db.AIConfig.Provider.Set(strings.ToUpper(req.Provider)),
		db.AIConfig.ModelName.Set(req.ModelName),
		db.AIConfig.SystemPrompt.Set(req.SystemPrompt),
		db.AIConfig.DailyLimitPerUsr.Set(req.DailyLimitPerUsr),
		db.AIConfig.IsEnabled.Set(req.IsEnabled),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	h.recordAudit(r.Context(), actorID, "AI_CONFIG_UPDATED", "AIConfig", key, req)
	response.Success(w, http.StatusOK, "AI configuration updated", updated)
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Route("/admin", func(r chi.Router) {
		r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
		r.Use(middleware.RequireRole("ADMIN", "SUPER_ADMIN"))

		r.Get("/overview", h.GetOverview)
		r.Get("/content", h.ListAllContent)

		// Role-Based Access Management (RBAC)
		r.Get("/rbac", h.GetRBACMatrix)
		r.Post("/rbac/permissions", h.CreatePermission)
		r.Put("/rbac/roles/{role}/permissions", h.UpdateRolePermissions)

		// Users & Subscriptions
		r.Get("/users", h.ListUsers)
		r.Get("/users/{id}/activity", h.GetUserActivity)
		r.Patch("/users/{id}", h.UpdateUser)
		r.Post("/users/{id}/subscription", h.ManageSubscription)

		// Problems, Courses, Incidents
		r.Post("/problems", h.CreateProblem)
		r.Patch("/problems/{id}", h.UpdateProblem)
		r.Patch("/problems/{id}/toggle-publish", h.ToggleProblemPublish)
		r.Post("/courses", h.CreateCourse)
		r.Patch("/courses/{id}/toggle-publish", h.ToggleCoursePublish)
		r.Post("/incidents", h.CreateIncident)
		r.Patch("/incidents/{id}/toggle-publish", h.ToggleIncidentPublish)

		// Platform & AI Management
		r.Post("/coupons", h.CreateCoupon)
		r.Patch("/coupons/{id}/toggle", h.ToggleCoupon)
		r.Post("/announcements", h.CreateAnnouncement)
		r.Patch("/announcements/{id}/toggle", h.ToggleAnnouncement)
		r.Patch("/tickets/{id}", h.UpdateTicket)
		r.Put("/ai-configs/{key}", h.UpdateAIConfig)
	})
}
