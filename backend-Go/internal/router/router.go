package router

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	chimiddleware "github.com/go-chi/chi/v5/middleware"

	"go-mini-setup/internal/admin"
	"go-mini-setup/internal/auth"
	"go-mini-setup/internal/community"
	"go-mini-setup/internal/course"
	"go-mini-setup/internal/dashboard"
	"go-mini-setup/internal/interview"
	"go-mini-setup/internal/problem"
	"go-mini-setup/internal/profile"
	"go-mini-setup/internal/simulation"
	"go-mini-setup/internal/studio"
	"go-mini-setup/internal/user"
	"go-mini-setup/pkg/middleware"
	"go-mini-setup/pkg/response"
)

// Handlers collects all module handlers and global configurations for injection into the router.
type Handlers struct {
	User            *user.Handler
	Auth            *auth.Handler
	Studio          *studio.Handler
	Simulation      *simulation.Handler
	Problem         *problem.Handler
	Course          *course.Handler
	Interview       *interview.Handler
	Profile         *profile.Handler
	Dashboard       *dashboard.Handler
	Community       *community.Handler
	Admin           *admin.Handler
	CORSOrigins     []string
	JWTAccessSecret string
	JWTIssuer       string
	JWTAudience     string
}

// NewRouter constructs the global application router with all middlewares and mounted modules.
func NewRouter(h *Handlers) http.Handler {
	r := chi.NewRouter()

	// Global Core Middlewares
	r.Use(chimiddleware.RequestID)
	r.Use(chimiddleware.RealIP)
	r.Use(middleware.RequestLogger())
	r.Use(middleware.Recoverer())
	r.Use(middleware.CORS(h.CORSOrigins...))
	r.Use(middleware.Timeout(60 * time.Second))
	r.Use(middleware.GlobalRateLimiter())

	// Root Welcome / Directory Index
	r.Get("/", func(w http.ResponseWriter, r *http.Request) {
		response.Success(w, http.StatusOK, "SystemForge Engineering Platform API", map[string]interface{}{
			"architecture": "Modular Layered (Chi + Prisma ORM + PostgreSQL)",
			"version":      "2.1.0",
			"modules": []string{
				"auth", "users", "profile", "studio", "problems",
				"simulations", "courses", "interviews", "ai", "community", "dashboard", "admin",
			},
		})
	})

	// Base Health Check
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		response.Success(w, http.StatusOK, "Service is healthy", map[string]interface{}{
			"status":    "UP",
			"timestamp": time.Now().UTC(),
			"version":   "2.1.0",
		})
	})

	// API v1 Namespace
	r.Route("/api/v1", func(r chi.Router) {
		if h.Auth != nil {
			auth.RegisterRoutes(r, h.Auth, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.User != nil {
			user.RegisterRoutes(r, h.User, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Profile != nil {
			profile.RegisterRoutes(r, h.Profile, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Studio != nil {
			studio.RegisterRoutes(r, h.Studio, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Simulation != nil {
			simulation.RegisterRoutes(r, h.Simulation, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Problem != nil {
			problem.RegisterRoutes(r, h.Problem, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Course != nil {
			course.RegisterRoutes(r, h.Course, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Interview != nil {
			interview.RegisterRoutes(r, h.Interview, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Dashboard != nil {
			dashboard.RegisterRoutes(r, h.Dashboard, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Community != nil {
			community.RegisterRoutes(r, h.Community, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
		if h.Admin != nil {
			admin.RegisterRoutes(r, h.Admin, h.JWTAccessSecret, h.JWTIssuer, h.JWTAudience)
		}
	})

	// Custom 404 Not Found JSON Handler
	r.NotFound(func(w http.ResponseWriter, r *http.Request) {
		response.Error(w, http.StatusNotFound, "Route not found")
	})

	// Custom 405 Method Not Allowed JSON Handler
	r.MethodNotAllowed(func(w http.ResponseWriter, r *http.Request) {
		response.Error(w, http.StatusMethodNotAllowed, "Method not allowed")
	})

	return r
}
