package course

import (
	"context"
	"encoding/json"
	"fmt"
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

func (h *Handler) ListCourses(w http.ResponseWriter, r *http.Request) {
	category := strings.TrimSpace(r.URL.Query().Get("category"))
	difficulty := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("difficulty")))
	path := strings.TrimSpace(r.URL.Query().Get("path"))

	var filters []db.CourseWhereParam
	filters = append(filters, db.Course.IsPublished.Equals(true))
	if category != "" && category != "ALL" {
		filters = append(filters, db.Course.Category.Equals(category))
	}
	if difficulty != "" && difficulty != "ALL" {
		filters = append(filters, db.Course.Difficulty.Equals(db.Difficulty(difficulty)))
	}
	if path != "" {
		filters = append(filters, db.Course.LearningPath.Equals(path))
	}

	courses, err := h.client.Course.FindMany(filters...).OrderBy(
		db.Course.CreatedAt.Order(db.SortOrderAsc),
	).With(
		db.Course.Instructor.Fetch(),
		db.Course.Sections.Fetch().With(db.CourseSection.Lessons.Fetch()),
		db.Course.Reviews.Fetch(),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	userID, hasUser := middleware.GetUserID(r.Context())
	enrollmentMap := make(map[string]db.EnrollmentModel)
	if hasUser {
		if enrolls, err := h.client.Enrollment.FindMany(db.Enrollment.UserID.Equals(userID)).Exec(r.Context()); err == nil {
			for _, e := range enrolls {
				enrollmentMap[e.CourseID] = e
			}
		}
	}

	out := make([]map[string]interface{}, 0, len(courses))
	for _, c := range courses {
		lessonCount := 0
		for _, s := range c.Sections() {
			lessonCount += len(s.Lessons())
		}
		avgRating := 4.8
		reviews := c.Reviews()
		if len(reviews) > 0 {
			sum := 0
			for _, rv := range reviews {
				sum += rv.Rating
			}
			avgRating = float64(sum) / float64(len(reviews))
		}
		var enrolled interface{} = nil
		if en, ok := enrollmentMap[c.ID]; ok {
			enrolled = en
		}
		instName := "Staff Architect"
		if n, ok := c.Instructor().Name(); ok {
			instName = n
		}
		out = append(out, map[string]interface{}{
			"id":             c.ID,
			"slug":           c.Slug,
			"title":          c.Title,
			"subtitle":       c.Subtitle,
			"description":    c.Description,
			"category":       c.Category,
			"difficulty":     c.Difficulty,
			"estimatedHours": c.EstimatedHours,
			"isPremium":      c.IsPremium,
			"isDemo":         c.IsDemo,
			"learningPath":   c.LearningPath,
			"instructorName": instName,
			"lessonCount":    lessonCount,
			"sectionCount":   len(c.Sections()),
			"rating":         avgRating,
			"reviewCount":    len(reviews),
			"enrollment":     enrolled,
		})
	}
	response.Success(w, http.StatusOK, "Courses fetched", out)
}

func (h *Handler) GetCourse(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	c, err := h.client.Course.FindUnique(db.Course.Slug.Equals(slug)).With(
		db.Course.Instructor.Fetch(),
		db.Course.Sections.Fetch().OrderBy(db.CourseSection.OrderIndex.Order(db.SortOrderAsc)).With(
			db.CourseSection.Lessons.Fetch().OrderBy(db.Lesson.OrderIndex.Order(db.SortOrderAsc)).With(
				db.Lesson.Quizzes.Fetch().With(db.Quiz.Questions.Fetch().OrderBy(db.QuizQuestion.OrderIndex.Order(db.SortOrderAsc))),
				db.Lesson.Assignments.Fetch(),
			),
		),
		db.Course.Reviews.Fetch().With(db.CourseReview.User.Fetch()),
	).Exec(r.Context())
	if err != nil || c == nil {
		errors.HandleError(w, errors.NewNotFoundError("course not found"))
		return
	}

	userID, hasUser := middleware.GetUserID(r.Context())
	var enrollment *db.EnrollmentModel
	progressMap := make(map[string]db.LessonProgressModel)

	if hasUser {
		if en, err := h.client.Enrollment.FindUnique(
			db.Enrollment.UserIDCourseID(db.Enrollment.UserID.Equals(userID), db.Enrollment.CourseID.Equals(c.ID)),
		).Exec(r.Context()); err == nil {
			enrollment = en
		}
		if lp, err := h.client.LessonProgress.FindMany(db.LessonProgress.UserID.Equals(userID)).Exec(r.Context()); err == nil {
			for _, item := range lp {
				progressMap[item.LessonID] = item
			}
		}
	}

	response.Success(w, http.StatusOK, "Course loaded", map[string]interface{}{
		"course":         c,
		"enrollment":     enrollment,
		"lessonProgress": progressMap,
	})
}

func (h *Handler) EnrollCourse(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	slug := chi.URLParam(r, "slug")
	c, err := h.client.Course.FindUnique(db.Course.Slug.Equals(slug)).Exec(r.Context())
	if err != nil || c == nil {
		errors.HandleError(w, errors.NewNotFoundError("course not found"))
		return
	}

	existing, _ := h.client.Enrollment.FindUnique(
		db.Enrollment.UserIDCourseID(db.Enrollment.UserID.Equals(userID), db.Enrollment.CourseID.Equals(c.ID)),
	).Exec(r.Context())
	if existing != nil {
		response.Success(w, http.StatusOK, "Already enrolled", existing)
		return
	}

	en, err := h.client.Enrollment.CreateOne(
		db.Enrollment.User.Link(db.User.ID.Equals(userID)),
		db.Enrollment.Course.Link(db.Course.ID.Equals(c.ID)),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusCreated, "Enrolled in course", en)
}

type LessonProgressRequest struct {
	Completed  *bool   `json:"completed,omitempty"`
	Bookmarked *bool   `json:"bookmarked,omitempty"`
	Notes      *string `json:"notes,omitempty"`
	VideoSec   *int    `json:"videoSec,omitempty"`
}

func (h *Handler) UpdateLessonProgress(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	lessonID := chi.URLParam(r, "lessonId")

	lesson, err := h.client.Lesson.FindUnique(db.Lesson.ID.Equals(lessonID)).With(
		db.Lesson.Section.Fetch(),
	).Exec(r.Context())
	if err != nil || lesson == nil {
		errors.HandleError(w, errors.NewNotFoundError("lesson not found"))
		return
	}

	var req LessonProgressRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid progress payload"))
		return
	}

	existing, _ := h.client.LessonProgress.FindUnique(
		db.LessonProgress.UserIDLessonID(db.LessonProgress.UserID.Equals(userID), db.LessonProgress.LessonID.Equals(lessonID)),
	).Exec(r.Context())

	var saved *db.LessonProgressModel
	if existing == nil {
		var params []db.LessonProgressSetParam
		if req.Completed != nil {
			params = append(params, db.LessonProgress.Completed.Set(*req.Completed))
			if *req.Completed {
				params = append(params, db.LessonProgress.CompletedAt.Set(time.Now().UTC()))
			}
		}
		if req.Bookmarked != nil {
			params = append(params, db.LessonProgress.Bookmarked.Set(*req.Bookmarked))
		}
		if req.Notes != nil {
			params = append(params, db.LessonProgress.Notes.Set(*req.Notes))
		}
		if req.VideoSec != nil {
			params = append(params, db.LessonProgress.VideoSec.Set(*req.VideoSec))
		}
		saved, err = h.client.LessonProgress.CreateOne(
			db.LessonProgress.User.Link(db.User.ID.Equals(userID)),
			db.LessonProgress.Lesson.Link(db.Lesson.ID.Equals(lessonID)),
			params...,
		).Exec(r.Context())
	} else {
		var params []db.LessonProgressSetParam
		if req.Completed != nil {
			params = append(params, db.LessonProgress.Completed.Set(*req.Completed))
			if *req.Completed {
				params = append(params, db.LessonProgress.CompletedAt.Set(time.Now().UTC()))
			}
		}
		if req.Bookmarked != nil {
			params = append(params, db.LessonProgress.Bookmarked.Set(*req.Bookmarked))
		}
		if req.Notes != nil {
			params = append(params, db.LessonProgress.Notes.Set(*req.Notes))
		}
		if req.VideoSec != nil {
			params = append(params, db.LessonProgress.VideoSec.Set(*req.VideoSec))
		}
		saved, err = h.client.LessonProgress.FindUnique(db.LessonProgress.ID.Equals(existing.ID)).Update(params...).Exec(r.Context())
	}
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	// Recompute enrollment progress
	courseID := lesson.Section().CourseID
	h.recalculateCourseProgress(r.Context(), userID, courseID, lessonID)

	response.Success(w, http.StatusOK, "Lesson progress saved", saved)
}

func (h *Handler) recalculateCourseProgress(ctx context.Context, userID, courseID, lastLessonID string) {
	c, err := h.client.Course.FindUnique(db.Course.ID.Equals(courseID)).With(
		db.Course.Sections.Fetch().With(db.CourseSection.Lessons.Fetch()),
	).Exec(ctx)
	if err != nil || c == nil {
		return
	}

	lessonIDs := make(map[string]bool)
	for _, s := range c.Sections() {
		for _, l := range s.Lessons() {
			lessonIDs[l.ID] = true
		}
	}
	if len(lessonIDs) == 0 {
		return
	}

	progressList, _ := h.client.LessonProgress.FindMany(
		db.LessonProgress.UserID.Equals(userID),
		db.LessonProgress.Completed.Equals(true),
	).Exec(ctx)

	completedCount := 0
	for _, p := range progressList {
		if lessonIDs[p.LessonID] {
			completedCount++
		}
	}
	pct := float64(completedCount) * 100.0 / float64(len(lessonIDs))

	params := []db.EnrollmentSetParam{
		db.Enrollment.ProgressPct.Set(pct),
		db.Enrollment.LastLessonID.Set(lastLessonID),
	}
	if pct >= 100 {
		params = append(params,
			db.Enrollment.CompletedAt.Set(time.Now().UTC()),
			db.Enrollment.CertificateID.Set(fmt.Sprintf("CERT-%s-%s", strings.ToUpper(c.Slug[:minInt(6, len(c.Slug))]), userID[:6])),
		)
	}
	_, _ = h.client.Enrollment.FindUnique(
		db.Enrollment.UserIDCourseID(db.Enrollment.UserID.Equals(userID), db.Enrollment.CourseID.Equals(courseID)),
	).Update(params...).Exec(ctx)
}

func minInt(a, b int) int {
	if a < b {
		return a
	}
	return b
}

type SubmitQuizRequest struct {
	Answers map[string]int `json:"answers"`
}

func (h *Handler) SubmitQuiz(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	quizID := chi.URLParam(r, "quizId")

	q, err := h.client.Quiz.FindUnique(db.Quiz.ID.Equals(quizID)).With(
		db.Quiz.Questions.Fetch(),
	).Exec(r.Context())
	if err != nil || q == nil {
		errors.HandleError(w, errors.NewNotFoundError("quiz not found"))
		return
	}

	var req SubmitQuizRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid quiz answers"))
		return
	}

	questions := q.Questions()
	correct := 0
	for _, ques := range questions {
		if ans, ok := req.Answers[ques.ID]; ok && ans == ques.CorrectIndex {
			correct++
		}
	}
	score := 0
	if len(questions) > 0 {
		score = (correct * 100) / len(questions)
	}
	passed := score >= q.PassingScore
	ansJSON, _ := json.Marshal(req.Answers)

	attempt, err := h.client.QuizAttempt.CreateOne(
		db.QuizAttempt.Quiz.Link(db.Quiz.ID.Equals(quizID)),
		db.QuizAttempt.User.Link(db.User.ID.Equals(userID)),
		db.QuizAttempt.Answers.Set(db.JSON(ansJSON)),
		db.QuizAttempt.Score.Set(score),
		db.QuizAttempt.Passed.Set(passed),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusCreated, "Quiz graded", map[string]interface{}{
		"attempt": attempt,
		"correct": correct,
		"total":   len(questions),
	})
}

type ReviewRequest struct {
	Rating  int    `json:"rating"`
	Comment string `json:"comment"`
}

func (h *Handler) SubmitReview(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	slug := chi.URLParam(r, "slug")
	c, err := h.client.Course.FindUnique(db.Course.Slug.Equals(slug)).Exec(r.Context())
	if err != nil || c == nil {
		errors.HandleError(w, errors.NewNotFoundError("course not found"))
		return
	}
	var req ReviewRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Rating < 1 || req.Rating > 5 {
		errors.HandleError(w, errors.NewBadRequestError("rating (1-5) and comment are required"))
		return
	}
	rv, err := h.client.CourseReview.CreateOne(
		db.CourseReview.Course.Link(db.Course.ID.Equals(c.ID)),
		db.CourseReview.User.Link(db.User.ID.Equals(userID)),
		db.CourseReview.Rating.Set(req.Rating),
		db.CourseReview.Comment.Set(req.Comment),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusCreated, "Review submitted", rv)
}

type CreateCourseRequest struct {
	Slug           string  `json:"slug"`
	Title          string  `json:"title"`
	Subtitle       string  `json:"subtitle"`
	Description    string  `json:"description"`
	Category       string  `json:"category"`
	Difficulty     string  `json:"difficulty"`
	EstimatedHours float64 `json:"estimatedHours"`
	LearningPath   string  `json:"learningPath"`
	IsPremium      bool    `json:"isPremium"`
}

func (h *Handler) CreateCourse(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	var req CreateCourseRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.Title) == "" {
		errors.HandleError(w, errors.NewBadRequestError("title is required"))
		return
	}
	if req.Slug == "" {
		req.Slug = strings.ToLower(strings.ReplaceAll(strings.TrimSpace(req.Title), " ", "-"))
	}
	if req.Difficulty == "" {
		req.Difficulty = "MEDIUM"
	}
	if req.EstimatedHours <= 0 {
		req.EstimatedHours = 6
	}

	c, err := h.client.Course.CreateOne(
		db.Course.Slug.Set(req.Slug),
		db.Course.Title.Set(req.Title),
		db.Course.Subtitle.Set(req.Subtitle),
		db.Course.Description.Set(req.Description),
		db.Course.Category.Set(req.Category),
		db.Course.Instructor.Link(db.User.ID.Equals(userID)),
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
	response.Success(w, http.StatusCreated, "Course created", c)
}

func (h *Handler) InstructorCourses(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	courses, err := h.client.Course.FindMany(
		db.Course.InstructorID.Equals(userID),
	).With(
		db.Course.Enrollments.Fetch(),
		db.Course.Sections.Fetch().With(db.CourseSection.Lessons.Fetch()),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Instructor courses loaded", courses)
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Route("/courses", func(r chi.Router) {
		r.With(middleware.OptionalAuth(jwtSecret, jwtIssuer, jwtAudience)).Get("/", h.ListCourses)
		r.With(middleware.OptionalAuth(jwtSecret, jwtIssuer, jwtAudience)).Get("/{slug}", h.GetCourse)

		r.Group(func(r chi.Router) {
			r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
			r.Post("/{slug}/enroll", h.EnrollCourse)
			r.Post("/{slug}/reviews", h.SubmitReview)
			r.Put("/lessons/{lessonId}/progress", h.UpdateLessonProgress)
			r.Post("/quizzes/{quizId}/submit", h.SubmitQuiz)
		})

		r.Group(func(r chi.Router) {
			r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
			r.Use(middleware.RequireRole("INSTRUCTOR", "ADMIN", "SUPER_ADMIN"))
			r.Get("/instructor/mine", h.InstructorCourses)
			r.Post("/", h.CreateCourse)
		})
	})
}
