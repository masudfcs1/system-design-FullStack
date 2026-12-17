package dashboard

import (
	"net/http"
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

func (h *Handler) GetLearnerDashboard(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}

	prof, _ := h.client.UserProfile.FindUnique(db.UserProfile.UserID.Equals(userID)).Exec(r.Context())
	subs, _ := h.client.ProblemSubmission.FindMany(db.ProblemSubmission.UserID.Equals(userID)).OrderBy(
		db.ProblemSubmission.CreatedAt.Order(db.SortOrderDesc),
	).With(db.ProblemSubmission.Problem.Fetch()).Exec(r.Context())
	archs, _ := h.client.Architecture.FindMany(db.Architecture.UserID.Equals(userID)).OrderBy(
		db.Architecture.UpdatedAt.Order(db.SortOrderDesc),
	).Exec(r.Context())
	enrolls, _ := h.client.Enrollment.FindMany(db.Enrollment.UserID.Equals(userID)).OrderBy(
		db.Enrollment.UpdatedAt.Order(db.SortOrderDesc),
	).With(db.Enrollment.Course.Fetch()).Exec(r.Context())
	incEvals, _ := h.client.IncidentEvaluation.FindMany(db.IncidentEvaluation.UserID.Equals(userID)).OrderBy(
		db.IncidentEvaluation.CreatedAt.Order(db.SortOrderDesc),
	).With(db.IncidentEvaluation.Incident.Fetch()).Exec(r.Context())
	achievements, _ := h.client.UserAchievement.FindMany(db.UserAchievement.UserID.Equals(userID)).With(
		db.UserAchievement.Achievement.Fetch(),
	).Exec(r.Context())
	announcements, _ := h.client.Announcement.FindMany(db.Announcement.IsActive.Equals(true)).OrderBy(
		db.Announcement.CreatedAt.Order(db.SortOrderDesc),
	).Take(3).Exec(r.Context())

	solvedSet := make(map[string]bool)
	totalScore := 0
	for _, s := range subs {
		totalScore += s.Score
		if s.Status == "ACCEPTED" {
			solvedSet[s.ProblemID] = true
		}
	}
	avgScore := 0
	if len(subs) > 0 {
		avgScore = totalScore / len(subs)
	}

	coursesCompleted := 0
	for _, e := range enrolls {
		if _, ok := e.CompletedAt(); ok {
			coursesCompleted++
		}
	}

	// Build 7-day weekly activity series from real DB timestamps
	now := time.Now().UTC()
	dayNames := []string{"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"}
	weeklyActivity := make([]map[string]interface{}, 7)
	for i := 6; i >= 0; i-- {
		d := now.AddDate(0, 0, -i)
		dateKey := d.Format("2006-01-02")
		subCount := 0
		incCount := 0
		for _, s := range subs {
			if s.CreatedAt.Format("2006-01-02") == dateKey {
				subCount++
			}
		}
		for _, ev := range incEvals {
			if ev.CreatedAt.Format("2006-01-02") == dateKey {
				incCount++
			}
		}
		weeklyActivity[6-i] = map[string]interface{}{
			"day":         dayNames[d.Weekday()],
			"date":        dateKey,
			"submissions": subCount,
			"incidents":   incCount,
			"xp":          subCount*120 + incCount*180,
		}
	}

	// Recent activity feed
	recentActivity := make([]map[string]interface{}, 0)
	for i, s := range subs {
		if i >= 5 {
			break
		}
		recentActivity = append(recentActivity, map[string]interface{}{
			"type":      "PROBLEM_SUBMISSION",
			"title":     s.Problem().Title,
			"detail":    s.Status,
			"score":     s.Score,
			"createdAt": s.CreatedAt,
		})
	}
	for i, ev := range incEvals {
		if i >= 4 {
			break
		}
		recentActivity = append(recentActivity, map[string]interface{}{
			"type":      "INCIDENT_EVALUATION",
			"title":     ev.Incident().Title,
			"detail":    "Incident Post-Mortem",
			"score":     ev.OverallScore,
			"createdAt": ev.CreatedAt,
		})
	}

	// Recommended unsolved challenges
	allProblems, _ := h.client.Problem.FindMany(db.Problem.IsPublished.Equals(true)).Take(10).Exec(r.Context())
	recommended := make([]db.ProblemModel, 0, 4)
	for _, p := range allProblems {
		if !solvedSet[p.ID] {
			recommended = append(recommended, p)
			if len(recommended) >= 4 {
				break
			}
		}
	}

	xp := 0
	streak := 0
	hours := 0.0
	skillLevel := "INTERMEDIATE"
	dailyGoal := 30
	weeklyGoal := 5
	if prof != nil {
		xp = prof.Xp
		streak = prof.StreakDays
		hours = prof.TotalLearningHours
		skillLevel = prof.ExperienceLevel
		dailyGoal = prof.DailyGoalMinutes
		weeklyGoal = prof.WeeklyGoalProblems
	}

	response.Success(w, http.StatusOK, "Dashboard stats loaded", map[string]interface{}{
		"stats": map[string]interface{}{
			"problemsSolved":       len(solvedSet),
			"designsCompleted":     len(archs),
			"coursesEnrolled":      len(enrolls),
			"coursesCompleted":     coursesCompleted,
			"incidentsResolved":    len(incEvals),
			"currentStreak":        streak,
			"totalLearningHours":   hours,
			"averageDesignScore":   avgScore,
			"xp":                   xp,
			"skillLevel":           skillLevel,
			"dailyGoalMinutes":     dailyGoal,
			"weeklyGoalProblems":   weeklyGoal,
		},
		"weeklyActivity":      weeklyActivity,
		"recentActivity":      recentActivity,
		"enrollments":         enrolls,
		"architectures":       archs,
		"recommendedProblems": recommended,
		"achievements":        achievements,
		"announcements":       announcements,
	})
}

func (h *Handler) GetPublicPlatformStats(w http.ResponseWriter, r *http.Request) {
	problems, _ := h.client.Problem.FindMany(db.Problem.IsPublished.Equals(true)).Exec(r.Context())
	courses, _ := h.client.Course.FindMany(db.Course.IsPublished.Equals(true)).Exec(r.Context())
	incidents, _ := h.client.Incident.FindMany(db.Incident.IsPublished.Equals(true)).Exec(r.Context())
	users, _ := h.client.User.FindMany().Exec(r.Context())

	hldCount := 0
	lldCount := 0
	for _, p := range problems {
		if p.Kind == db.ProblemKindLld {
			lldCount++
		} else {
			hldCount++
		}
	}

	response.Success(w, http.StatusOK, "Platform stats fetched", map[string]interface{}{
		"hldProblems":       hldCount,
		"lldProblems":       lldCount,
		"incidentScenarios": len(incidents),
		"courses":           len(courses),
		"engineers":         len(users),
	})
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Get("/platform/stats", h.GetPublicPlatformStats)
	r.With(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience)).Get("/dashboard", h.GetLearnerDashboard)
}
