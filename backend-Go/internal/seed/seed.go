package seed

import (
	"context"
	"encoding/json"
	"log"
	"time"

	"golang.org/x/crypto/bcrypt"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/internal/studio"
)

// EnsureDemoData idempotently seeds demo accounts, courses, problems, incidents, achievements, and sample activity.
func EnsureDemoData(ctx context.Context, client *db.PrismaClient) {
	log.Println("[Seed] Checking platform seed state...")

	studentID, instructorID, adminID := seedUsersAndProfiles(ctx, client)
	seedPermissionsAndAI(ctx, client)
	seedAchievements(ctx, client, studentID)
	seedHLDProblems(ctx, client, studentID)
	seedLLDProblems(ctx, client)
	seedTop100Catalog(ctx, client)
	seedIncidents(ctx, client)
	seedCourses(ctx, client, instructorID, studentID)
	seedCommunityAndPlatform(ctx, client, studentID, adminID)

	log.Println("[Seed] Platform seed verification complete.")
}

func seedUsersAndProfiles(ctx context.Context, client *db.PrismaClient) (studentID, instructorID, adminID string) {
	hashBytes, _ := bcrypt.GenerateFromPassword([]byte("Password123!"), bcrypt.DefaultCost)
	pwHash := string(hashBytes)

	type demoAcct struct {
		Email    string
		Name     string
		Role     db.Role
		Username string
		Title    string
		Company  string
		XP       int
		Streak   int
		Hours    float64
		Solved   int
		Designs  int
		Incidents int
	}

	accounts := []demoAcct{
		{
			Email: "student@systemforge.dev", Name: "Alex Chen (Demo Student)", Role: db.RoleUser,
			Username: "alex_chen", Title: "Senior Backend Engineer", Company: "Demo Learner",
			XP: 1850, Streak: 9, Hours: 24.5, Solved: 4, Designs: 3, Incidents: 2,
		},
		{
			Email: "instructor@systemforge.dev", Name: "Dr. Maya Patel (Demo Instructor)", Role: db.RoleInstructor,
			Username: "maya_patel", Title: "Principal Distributed Systems Architect", Company: "SystemForge Academy",
			XP: 4920, Streak: 34, Hours: 88.0, Solved: 14, Designs: 11, Incidents: 9,
		},
		{
			Email: "admin@systemforge.dev", Name: "Jordan Rivera (Demo Admin)", Role: db.RoleAdmin,
			Username: "jordan_admin", Title: "Platform Operations Lead", Company: "SystemForge",
			XP: 3100, Streak: 15, Hours: 42.0, Solved: 8, Designs: 5, Incidents: 6,
		},
		{
			Email: "superadmin@systemforge.dev", Name: "Elena Vance (Demo Super Admin)", Role: db.RoleSuperAdmin,
			Username: "elena_super", Title: "VP of Engineering", Company: "SystemForge",
			XP: 6400, Streak: 45, Hours: 120.0, Solved: 15, Designs: 14, Incidents: 12,
		},
	}

	for _, a := range accounts {
		existing, _ := client.User.FindUnique(db.User.Email.Equals(a.Email)).Exec(ctx)
		var uid string
		if existing == nil {
			created, err := client.User.CreateOne(
				db.User.Email.Set(a.Email),
				db.User.Name.Set(a.Name),
				db.User.Password.Set(pwHash),
				db.User.Role.Set(a.Role),
				db.User.EmailVerified.Set(true),
			).Exec(ctx)
			if err != nil {
				continue
			}
			uid = created.ID
		} else {
			uid = existing.ID
		}

		if a.Role == db.RoleUser {
			studentID = uid
		} else if a.Role == db.RoleInstructor {
			instructorID = uid
		} else if a.Role == db.RoleAdmin {
			adminID = uid
		}

		skills, _ := json.Marshal([]string{"Distributed Systems", "Go", "PostgreSQL", "Redis", "Kafka", "Kubernetes"})
		goals, _ := json.Marshal([]string{"Master Multi-Region Failover", "Solve 15 HLD Challenges", "Pass Staff Design Interviews"})

		if prof, _ := client.UserProfile.FindUnique(db.UserProfile.UserID.Equals(uid)).Exec(ctx); prof == nil {
			_, _ = client.UserProfile.CreateOne(
				db.UserProfile.User.Link(db.User.ID.Equals(uid)),
				db.UserProfile.Username.Set(a.Username),
				db.UserProfile.Title.Set(a.Title),
				db.UserProfile.Company.Set(a.Company),
				db.UserProfile.Bio.Set("Demo engineering account pre-populated with realistic system design progress."),
				db.UserProfile.Skills.Set(db.JSON(skills)),
				db.UserProfile.LearningGoals.Set(db.JSON(goals)),
				db.UserProfile.Xp.Set(a.XP),
				db.UserProfile.StreakDays.Set(a.Streak),
				db.UserProfile.TotalLearningHours.Set(a.Hours),
				db.UserProfile.LastActiveAt.Set(time.Now().UTC()),
			).Exec(ctx)
		}

		if lb, _ := client.LeaderboardEntry.FindUnique(db.LeaderboardEntry.UserID.Equals(uid)).Exec(ctx); lb == nil {
			_, _ = client.LeaderboardEntry.CreateOne(
				db.LeaderboardEntry.User.Link(db.User.ID.Equals(uid)),
				db.LeaderboardEntry.TotalXp.Set(a.XP),
				db.LeaderboardEntry.WeeklyXp.Set(a.XP/4),
				db.LeaderboardEntry.MonthlyXp.Set(a.XP/2),
				db.LeaderboardEntry.ProblemsSolved.Set(a.Solved),
				db.LeaderboardEntry.DesignsCompleted.Set(a.Designs),
				db.LeaderboardEntry.IncidentsResolved.Set(a.Incidents),
			).Exec(ctx)
		}
	}
	return studentID, instructorID, adminID
}

func seedPermissionsAndAI(ctx context.Context, client *db.PrismaClient) {
	perms := []struct {
		Key   string
		Desc  string
		Roles []db.Role
	}{
		{"studio:write", "Create, edit, version, and export HLD/LLD architectures", []db.Role{db.RoleUser, db.RolePremiumUser, db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"studio:ai_review", "Run AI-powered architecture review and mock interviews", []db.Role{db.RolePremiumUser, db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"problems:solve", "Attempt HLD/LLD challenges, reveal hints, and submit designs", []db.Role{db.RoleUser, db.RolePremiumUser, db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"incidents:simulate", "Run live incident simulations and post-mortems", []db.Role{db.RoleUser, db.RolePremiumUser, db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"courses:enroll", "Enroll in courses, track lesson progress, and take quizzes", []db.Role{db.RoleUser, db.RolePremiumUser, db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"courses:premium", "Access Pro/Premium distributed systems courses", []db.Role{db.RolePremiumUser, db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"courses:author", "Create and manage courses, sections, lessons, and quizzes", []db.Role{db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"community:moderate", "Moderate discussions, comments, and public blueprints", []db.Role{db.RoleInstructor, db.RoleAdmin, db.RoleSuperAdmin}},
		{"admin:overview", "View platform analytics, growth metrics, and audit logs", []db.Role{db.RoleAdmin, db.RoleSuperAdmin}},
		{"admin:users", "Manage user accounts, suspensions, and subscriptions", []db.Role{db.RoleAdmin, db.RoleSuperAdmin}},
		{"admin:roles", "Assign standard roles and configure role permissions", []db.Role{db.RoleAdmin, db.RoleSuperAdmin}},
		{"admin:content", "Create, edit, publish, and archive problems, courses, and incidents", []db.Role{db.RoleAdmin, db.RoleSuperAdmin}},
		{"admin:ai", "Configure AI providers, prompts, and daily usage limits", []db.Role{db.RoleAdmin, db.RoleSuperAdmin}},
		{"admin:super", "Assign SUPER_ADMIN role and modify Super Admin RBAC policies", []db.Role{db.RoleSuperAdmin}},
	}

	existingPerms, _ := client.Permission.FindMany().Exec(ctx)
	permByKey := make(map[string]string, len(existingPerms))
	for _, ep := range existingPerms {
		permByKey[ep.Key] = ep.ID
	}

	existingRP, _ := client.RolePermission.FindMany().Exec(ctx)
	rpSet := make(map[string]bool, len(existingRP))
	for _, rp := range existingRP {
		rpSet[string(rp.Role)+"|"+rp.PermissionID] = true
	}

	for _, p := range perms {
		pid, ok := permByKey[p.Key]
		if !ok {
			created, err := client.Permission.CreateOne(
				db.Permission.Key.Set(p.Key),
				db.Permission.Description.Set(p.Desc),
			).Exec(ctx)
			if err != nil {
				continue
			}
			pid = created.ID
			permByKey[p.Key] = pid
		}
		for _, r := range p.Roles {
			if !rpSet[string(r)+"|"+pid] {
				_, _ = client.RolePermission.CreateOne(
					db.RolePermission.Role.Set(r),
					db.RolePermission.Permission.Link(db.Permission.ID.Equals(pid)),
				).Exec(ctx)
			}
		}
	}

	aiConfigs := []struct {
		Key      string
		Provider string
		Model    string
		Prompt   string
	}{
		{
			Key: "architecture_review", Provider: "DETERMINISTIC", Model: "gpt-4o-mini",
			Prompt: "Review the provided system architecture for SPOFs, bottlenecks, security gaps, and trade-offs.",
		},
		{
			Key: "mock_interview", Provider: "DETERMINISTIC", Model: "gemini-2.0-flash",
			Prompt: "Act as a Principal Staff interviewer probing scalability, consistency, and failure modes.",
		},
	}
	for _, ac := range aiConfigs {
		if existing, _ := client.AIConfig.FindUnique(db.AIConfig.Key.Equals(ac.Key)).Exec(ctx); existing == nil {
			_, _ = client.AIConfig.CreateOne(
				db.AIConfig.Key.Set(ac.Key),
				db.AIConfig.SystemPrompt.Set(ac.Prompt),
				db.AIConfig.Provider.Set(ac.Provider),
				db.AIConfig.ModelName.Set(ac.Model),
			).Exec(ctx)
		}
	}
}

func seedAchievements(ctx context.Context, client *db.PrismaClient, studentID string) {
	items := []struct {
		Slug, Title, Desc, Icon, Cat string
		XP                           int
	}{
		{"first-blueprint", "First Blueprint", "Saved your first High-Level Architecture diagram in the Studio.", "Layers", "STUDIO", 100},
		{"incident-responder", "On-Call Responder", "Resolved your first live incident in the Incident Simulation Lab.", "ShieldAlert", "INCIDENT", 150},
		{"spof-hunter", "SPOF Eliminator", "Achieved a 90+ validation score with zero critical SPOF warnings.", "CheckCircle2", "STUDIO", 200},
		{"cache-architect", "Cache Strategist", "Mitigated a database overload scenario using Redis caching.", "Flame", "INCIDENT", 150},
		{"solid-craftsman", "SOLID Craftsman", "Completed an LLD UML class diagram using interfaces and clean separation.", "Shapes", "LLD", 150},
		{"streak-7", "7-Day Engineering Streak", "Maintained 7 consecutive days of architecture practice.", "Zap", "STREAK", 250},
		{"mock-interview-pro", "Staff Bar Raiser", "Completed an AI Mock System Design Interview with 80+ score.", "Mic", "INTERVIEW", 300},
		{"course-graduate", "Academy Graduate", "Finished 100% of lessons and quizzes in a structured course.", "GraduationCap", "LEARNING", 300},
		{"community-mentor", "Architecture Reviewer", "Shared a public diagram and contributed to community discussions.", "MessageSquare", "COMMUNITY", 120},
		{"scale-master", "Planet-Scale Architect", "Solved 10+ Hard/Expert system design challenges.", "Globe", "PROBLEMS", 500},
	}

	var earnedIDs []string
	for i, a := range items {
		existing, _ := client.Achievement.FindUnique(db.Achievement.Slug.Equals(a.Slug)).Exec(ctx)
		if existing == nil {
			created, err := client.Achievement.CreateOne(
				db.Achievement.Slug.Set(a.Slug),
				db.Achievement.Title.Set(a.Title),
				db.Achievement.Description.Set(a.Desc),
				db.Achievement.Icon.Set(a.Icon),
				db.Achievement.Category.Set(a.Cat),
				db.Achievement.XpReward.Set(a.XP),
			).Exec(ctx)
			if err == nil && i < 4 {
				earnedIDs = append(earnedIDs, created.ID)
			}
		} else if i < 4 {
			earnedIDs = append(earnedIDs, existing.ID)
		}
	}

	if studentID != "" {
		for _, aid := range earnedIDs {
			_, _ = client.UserAchievement.CreateOne(
				db.UserAchievement.User.Link(db.User.ID.Equals(studentID)),
				db.UserAchievement.Achievement.Link(db.Achievement.ID.Equals(aid)),
			).Exec(ctx)
		}
	}
}

func seedCommunityAndPlatform(ctx context.Context, client *db.PrismaClient, studentID, adminID string) {
	if studentID != "" {
		// Seed 2 sample saved architectures for student
		existingArchs, _ := client.Architecture.FindMany(db.Architecture.UserID.Equals(studentID)).Exec(ctx)
		if len(existingArchs) == 0 {
			nodes := []studio.CanvasNode{
				{ID: "c1", Type: "systemNode", Position: map[string]float64{"x": 60, "y": 180}, Data: map[string]interface{}{"componentType": "client", "label": "Web & Mobile Clients"}},
				{ID: "lb1", Type: "systemNode", Position: map[string]float64{"x": 280, "y": 180}, Data: map[string]interface{}{"componentType": "api-gateway", "label": "Edge API Gateway", "config": map[string]interface{}{"rateLimitRps": 10000, "replicas": 3}}},
				{ID: "app1", Type: "systemNode", Position: map[string]float64{"x": 520, "y": 180}, Data: map[string]interface{}{"componentType": "app-server", "label": "URL Shortener Go Service", "config": map[string]interface{}{"replicas": 4}}},
				{ID: "red1", Type: "systemNode", Position: map[string]float64{"x": 760, "y": 70}, Data: map[string]interface{}{"componentType": "redis", "label": "Redis Cluster Cache", "config": map[string]interface{}{"cacheStrategy": "Cache-Aside (Lazy)", "evictionPolicy": "allkeys-lru", "replication": true}}},
				{ID: "db1", Type: "systemNode", Position: map[string]float64{"x": 760, "y": 280}, Data: map[string]interface{}{"componentType": "postgresql", "label": "PostgreSQL Sharded", "config": map[string]interface{}{"replication": true, "readReplicas": 3}}},
				{ID: "obs1", Type: "systemNode", Position: map[string]float64{"x": 520, "y": 340}, Data: map[string]interface{}{"componentType": "prometheus", "label": "Prometheus + Grafana"}},
			}
			edges := []studio.CanvasEdge{
				{ID: "e1", Source: "c1", Target: "lb1", Label: "HTTPS"},
				{ID: "e2", Source: "lb1", Target: "app1", Label: "gRPC"},
				{ID: "e3", Source: "app1", Target: "red1", Label: "GET shortCode"},
				{ID: "e4", Source: "app1", Target: "db1", Label: "SQL Read/Write"},
				{ID: "e5", Source: "app1", Target: "obs1", Label: "Metrics"},
			}
			report := studio.ValidateArchitecture(nodes, edges, "HLD")
			nJSON, _ := json.Marshal(nodes)
			eJSON, _ := json.Marshal(edges)
			rJSON, _ := json.Marshal(report)

			arch, err := client.Architecture.CreateOne(
				db.Architecture.User.Link(db.User.ID.Equals(studentID)),
				db.Architecture.Title.Set("Demo: Global URL Shortener (100K RPS)"),
				db.Architecture.Description.Set("Sample reference blueprint saved in the System Design Studio."),
				db.Architecture.Kind.Set(db.ProblemKindHld),
				db.Architecture.IsPublic.Set(true),
				db.Architecture.Nodes.Set(db.JSON(nJSON)),
				db.Architecture.Edges.Set(db.JSON(eJSON)),
				db.Architecture.ValidationReport.Set(db.JSON(rJSON)),
			).Exec(ctx)
			if err == nil {
				_, _ = client.ArchitectureVersion.CreateOne(
					db.ArchitectureVersion.Architecture.Link(db.Architecture.ID.Equals(arch.ID)),
					db.ArchitectureVersion.VersionNumber.Set(1),
					db.ArchitectureVersion.Label.Set("Initial Demo Blueprint"),
					db.ArchitectureVersion.Nodes.Set(db.JSON(nJSON)),
					db.ArchitectureVersion.Edges.Set(db.JSON(eJSON)),
					db.ArchitectureVersion.Layers.Set(db.JSON([]byte(`[{"id":"default","name":"Core Architecture","visible":true}]`))),
					db.ArchitectureVersion.ValidationReport.Set(db.JSON(rJSON)),
				).Exec(ctx)
			}
		}

		// Seed discussions if empty
		existingDisc, _ := client.Discussion.FindMany().Exec(ctx)
		if len(existingDisc) == 0 {
			tags1, _ := json.Marshal([]string{"URL Shortener", "Snowflake ID", "Redis"})
			d1, err := client.Discussion.CreateOne(
				db.Discussion.User.Link(db.User.ID.Equals(studentID)),
				db.Discussion.Title.Set("Base62 Counter vs KGS vs Snowflake for URL Shortener?"),
				db.Discussion.Content.Set("In read-heavy URL shorteners (100:1 read/write), pre-generated Key Generation Service (KGS) tokens in Redis eliminate DB round-trips during writes, whereas Snowflake IDs avoid coordination. Which trade-off do staff interviewers prefer?"),
				db.Discussion.Tags.Set(db.JSON(tags1)),
				db.Discussion.Upvotes.Set(24),
			).Exec(ctx)
			if err == nil && adminID != "" {
				_, _ = client.Comment.CreateOne(
					db.Comment.Discussion.Link(db.Discussion.ID.Equals(d1.ID)),
					db.Comment.User.Link(db.User.ID.Equals(adminID)),
					db.Comment.Content.Set("Great comparison! Mentioning collision avoidance, non-predictability (security), and single-range Redis INCR batches usually covers every edge case."),
				).Exec(ctx)
			}

			tags2, _ := json.Marshal([]string{"Kafka", "Incident Lab", "Consumer Lag"})
			_, _ = client.Discussion.CreateOne(
				db.Discussion.User.Link(db.User.ID.Equals(studentID)),
				db.Discussion.Title.Set("Lessons from the Kafka Consumer Lag Incident Lab"),
				db.Discussion.Content.Set("Scaling consumer replicas past the partition count didn't help until we increased topic partitions and isolated poison-pill messages to a Dead-Letter Queue."),
				db.Discussion.Tags.Set(db.JSON(tags2)),
				db.Discussion.Upvotes.Set(19),
			).Exec(ctx)
		}

		// Seed notifications
		notifs, _ := client.Notification.FindMany(db.Notification.UserID.Equals(studentID)).Exec(ctx)
		if len(notifs) == 0 {
			_, _ = client.Notification.CreateOne(
				db.Notification.User.Link(db.User.ID.Equals(studentID)),
				db.Notification.Title.Set("Welcome to SystemForge Academy (Demo)"),
				db.Notification.Message.Set("Explore the HLD Studio, resolve live outages in the Incident Lab, or run a FAANG mock interview."),
				db.Notification.Type.Set("WELCOME"),
				db.Notification.Link.Set("/studio"),
			).Exec(ctx)
		}
	}

	// Seed coupon, announcement, and demo payment
	if c, _ := client.Coupon.FindUnique(db.Coupon.Code.Equals("SCALE2026")).Exec(ctx); c == nil {
		_, _ = client.Coupon.CreateOne(
			db.Coupon.Code.Set("SCALE2026"),
			db.Coupon.DiscountPct.Set(25),
			db.Coupon.MaxUses.Set(500),
		).Exec(ctx)
	}
	anns, _ := client.Announcement.FindMany().Exec(ctx)
	if len(anns) == 0 {
		_, _ = client.Announcement.CreateOne(
			db.Announcement.Title.Set("Incident Simulation Lab v2 Live"),
			db.Announcement.Message.Set("All 15 real-world production failure scenarios—including Cascading Service Failure and DDoS Mitigation—are now unlocked."),
			db.Announcement.Severity.Set("INFO"),
		).Exec(ctx)
	}

	if studentID != "" {
		subs, _ := client.Subscription.FindMany().Exec(ctx)
		if len(subs) == 0 {
			_, _ = client.Subscription.CreateOne(
				db.Subscription.User.Link(db.User.ID.Equals(studentID)),
				db.Subscription.CurrentPeriodEnd.Set(time.Now().UTC().AddDate(0, 1, 0)),
				db.Subscription.Plan.Set("PRO"),
				db.Subscription.AmountCents.Set(2900),
			).Exec(ctx)
			_, _ = client.Payment.CreateOne(
				db.Payment.User.Link(db.User.ID.Equals(studentID)),
				db.Payment.AmountCents.Set(2900),
				db.Payment.Description.Set("Pro Engineer Monthly Subscription (Demo)"),
			).Exec(ctx)
		}
		tickets, _ := client.SupportTicket.FindMany().Exec(ctx)
		if len(tickets) == 0 {
			_, _ = client.SupportTicket.CreateOne(
				db.SupportTicket.User.Link(db.User.ID.Equals(studentID)),
				db.SupportTicket.Subject.Set("Enable team workspace sharing for HLD Studio"),
				db.SupportTicket.Message.Set("We would like to invite 4 backend engineers to collaborate on our Kafka incident blueprint."),
				db.SupportTicket.Priority.Set("NORMAL"),
			).Exec(ctx)
		}
	}
}
