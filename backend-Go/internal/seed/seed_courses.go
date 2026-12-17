package seed

import (
	"context"
	"encoding/json"
	"fmt"

	"go-mini-setup/internal/database/db"
)

func seedCourses(ctx context.Context, client *db.PrismaClient, instructorID, studentID string) {
	if instructorID == "" {
		return
	}

	type courseSeed struct {
		Slug, Title, Subtitle, Desc, Category, Path string
		Diff                                        db.Difficulty
		Hours                                       float64
		Premium                                     bool
		Modules                                     []string
	}

	courses := []courseSeed{
		{
			Slug: "system-design-fundamentals", Title: "System Design Fundamentals", Subtitle: "From HTTP & DNS to horizontal scaling, caching, and CAP theorem.",
			Desc: "Master the core building blocks of modern distributed architectures with interactive diagrams and production quizzes.",
			Category: "System Design Fundamentals", Path: "Core Architecture Track", Diff: db.DifficultyEasy, Hours: 10, Premium: false,
			Modules: []string{"Client-Server & DNS Routing", "Reverse Proxies & Load Balancers", "Latency vs Throughput & Back-of-the-Envelope Math", "Relational vs NoSQL Trade-offs", "Caching Patterns & Eviction Policies", "Asynchronous Queues & Workers", "CAP Theorem & Consistency Models"},
		},
		{
			Slug: "advanced-high-level-design", Title: "Advanced High-Level Design (HLD)", Subtitle: "Architecting multi-region, planet-scale distributed systems.",
			Desc: "Deep dive into global replication, sharding, geo-routing, consistent hashing, and high-throughput ingestion pipelines.",
			Category: "Advanced HLD", Path: "Staff Engineer Track", Diff: db.DifficultyHard, Hours: 16, Premium: true,
			Modules: []string{"Consistent Hashing & Virtual Nodes", "Database Sharding & Cross-Shard Queries", "Multi-Region Active-Active Replication", "Global Anycast & GeoDNS Failover", "Time-Series & Analytics Pipelines", "Hot-Key Mitigation & Request Coalescing", "Chaos Testing & Failure Modes"},
		},
		{
			Slug: "low-level-design-mastery", Title: "Low-Level Design & SOLID Mastery", Subtitle: "Object-oriented modeling, UML class diagrams, and Go/TS/Java patterns.",
			Desc: "Learn to translate ambiguous product requirements into clean, extensible UML class diagrams and SOLID code.",
			Category: "Low-Level Design", Path: "Core Architecture Track", Diff: db.DifficultyMedium, Hours: 12, Premium: false,
			Modules: []string{"SOLID Principles in Production", "Strategy, Factory & Builder Patterns", "Observer, Decorator & Chain of Responsibility", "State Machines & Concurrency Safety", "Designing Parking Lot & Elevator LLD", "Designing Splitwise & Booking Locks", "UML Sequence & State Modeling"},
		},
		{
			Slug: "distributed-systems-internals", Title: "Distributed Systems Internals", Subtitle: "Consensus, Raft, vector clocks, idempotency, and distributed locks.",
			Desc: "Understand how Raft, Paxos, quorum reads/writes, fencing tokens, and transactional outboxes guarantee correctness.",
			Category: "Distributed Systems", Path: "Staff Engineer Track", Diff: db.DifficultyExpert, Hours: 18, Premium: true,
			Modules: []string{"Logical Clocks & Lamport Timestamps", "Leader Election & Raft Consensus", "Distributed Locking & Fencing Tokens", "Idempotency Keys & Exactly-Once Semantics", "Transactional Outbox & CDC", "Two-Phase Commit vs Saga Pattern", "Split-Brain Recovery Strategies"},
		},
		{
			Slug: "database-engineering-scale", Title: "Database Engineering at Scale", Subtitle: "B-Trees, LSM-Trees, MVCC, connection pooling, and read replicas.",
			Desc: "Inspect what happens inside PostgreSQL, MySQL InnoDB, Cassandra, and Redis under heavy concurrent loads.",
			Category: "Database Engineering", Path: "Backend Specialist Track", Diff: db.DifficultyMedium, Hours: 14, Premium: false,
			Modules: []string{"B-Tree vs LSM-Tree Storage Engines", "MVCC, Isolation Levels & Deadlocks", "Index Design & Query Plan Tuning", "Connection Pooling with PgBouncer", "Streaming Replication & Lag Handling", "Horizontal Partitioning & Citus", "Zero-Downtime Schema Migrations"},
		},
		{
			Slug: "cloud-kubernetes-architecture", Title: "Cloud & Kubernetes Architecture", Subtitle: "Multi-AZ resilience, HPA auto-scaling, service mesh, and FinOps.",
			Desc: "Design cloud-native production platforms with Kubernetes, Ingress controllers, observability, and cost controls.",
			Category: "Cloud Architecture", Path: "Cloud & SRE Track", Diff: db.DifficultyMedium, Hours: 11, Premium: false,
			Modules: []string{"VPC Networking & Private Subnets", "Kubernetes Pods, HPA & PDBs", "Ingress, Envoy & mTLS Service Mesh", "Object Storage & Presigned Data Planes", "Prometheus, Grafana & OpenTelemetry", "Multi-AZ vs Multi-Region Cost Trade-offs", "Zero-Downtime Blue/Green & Canary Deploys"},
		},
		{
			Slug: "microservices-event-driven", Title: "Microservices & Event-Driven Systems", Subtitle: "Kafka, RabbitMQ, CQRS, Dead-Letter Queues, and fault containment.",
			Desc: "Decouple complex domains safely using event buses, schema registries, backpressure, and circuit breakers.",
			Category: "Event-Driven Architecture", Path: "Backend Specialist Track", Diff: db.DifficultyHard, Hours: 13, Premium: true,
			Modules: []string{"Modular Monolith vs Microservices", "Kafka Partitions, Offsets & Consumer Groups", "Dead-Letter Queues & Poison-Pill Recovery", "CQRS & Event Sourcing Foundations", "Circuit Breakers, Bulkheads & Timeouts", "API Gateway & BFF Aggregation", "Distributed Tracing Across Async Queues"},
		},
		{
			Slug: "system-design-interview-prep", Title: "System Design Interview Blueprint", Subtitle: "45-minute execution framework for Senior & Staff FAANG interviews.",
			Desc: "Practice scoping requirements, capacity math, deep dives, and communicating architectural trade-offs clearly.",
			Category: "System Design Interview Preparation", Path: "Interview Readiness Track", Diff: db.DifficultyMedium, Hours: 9, Premium: false,
			Modules: []string{"The 45-Minute Interview Timebox", "Requirements & Back-of-Envelope Sizing", "Drawing Clear High-Level Topologies", "Database & API Contract Deep Dives", "Navigating Bottlenecks & Follow-Up Probes", "Articulating Trade-offs & Cost", "Live Walkthrough: Payments & Feeds"},
		},
	}

	existingList, _ := client.Course.FindMany().Exec(ctx)
	existingSlugs := make(map[string]bool, len(existingList))
	for _, ec := range existingList {
		existingSlugs[ec.Slug] = true
	}
	if len(existingSlugs) >= len(courses) {
		return
	}

	for cIdx, c := range courses {
		if existingSlugs[c.Slug] {
			continue
		}
		createdCourse, err := client.Course.CreateOne(
			db.Course.Slug.Set(c.Slug),
			db.Course.Title.Set(c.Title),
			db.Course.Subtitle.Set(c.Subtitle),
			db.Course.Description.Set(c.Desc),
			db.Course.Category.Set(c.Category),
			db.Course.Instructor.Link(db.User.ID.Equals(instructorID)),
			db.Course.Difficulty.Set(c.Diff),
			db.Course.EstimatedHours.Set(c.Hours),
			db.Course.IsPremium.Set(c.Premium),
			db.Course.LearningPath.Set(c.Path),
		).Exec(ctx)
		if err != nil {
			continue
		}

		// Split 7 modules into 2 sections (4 + 3) = 56 lessons total across 8 courses
		sec1, err1 := client.CourseSection.CreateOne(
			db.CourseSection.Course.Link(db.Course.ID.Equals(createdCourse.ID)),
			db.CourseSection.Title.Set("Foundations & Core Patterns"),
			db.CourseSection.OrderIndex.Set(1),
		).Exec(ctx)
		sec2, err2 := client.CourseSection.CreateOne(
			db.CourseSection.Course.Link(db.Course.ID.Equals(createdCourse.ID)),
			db.CourseSection.Title.Set("Production Scale & Resilience"),
			db.CourseSection.OrderIndex.Set(2),
		).Exec(ctx)
		if err1 != nil || err2 != nil {
			continue
		}

		for lIdx, modTitle := range c.Modules {
			targetSec := sec1.ID
			if lIdx >= 4 {
				targetSec = sec2.ID
			}
			lType := db.LessonTypeArticle
			if lIdx%3 == 0 {
				lType = db.LessonTypeVideo
			} else if lIdx%3 == 2 {
				lType = db.LessonTypeDiagram
			}
			content := fmt.Sprintf("# %s\n\n### Engineering Objectives\nIn this lesson from **%s**, we break down **%s** from first principles.\n\n- **Throughput & Latency**: Measure p95/p99 impact and eliminate synchronous bottlenecks.\n- **Failure Modes**: Identify single points of failure and design graceful degradation.\n- **Trade-offs**: Compare consistency, operational complexity, and infrastructure cost.\n\n> Practice applying this pattern directly inside the **System Design Studio** or test your instincts in the **Incident Simulation Lab**.", modTitle, c.Title, modTitle)

			lesson, lErr := client.Lesson.CreateOne(
				db.Lesson.Section.Link(db.CourseSection.ID.Equals(targetSec)),
				db.Lesson.Title.Set(modTitle),
				db.Lesson.Slug.Set(fmt.Sprintf("%s-l%d", c.Slug, lIdx+1)),
				db.Lesson.OrderIndex.Set(lIdx+1),
				db.Lesson.Content.Set(content),
				db.Lesson.Type.Set(lType),
				db.Lesson.DurationMin.Set(12+lIdx*3),
				db.Lesson.IsFree.Set(lIdx < 2),
			).Exec(ctx)
			if lErr != nil {
				continue
			}

			// Create 4 quizzes per course (32 quizzes total!)
			if lIdx < 4 {
				q, qErr := client.Quiz.CreateOne(
					db.Quiz.Lesson.Link(db.Lesson.ID.Equals(lesson.ID)),
					db.Quiz.Title.Set(fmt.Sprintf("Checkpoint Quiz: %s", modTitle)),
					db.Quiz.PassingScore.Set(70),
				).Exec(ctx)
				if qErr == nil {
					opts1, _ := json.Marshal([]string{
						"Protect primary databases with caching, pooling, and horizontal replicas",
						"Allow direct client connections to the primary database",
						"Disable timeouts so slow downstream calls wait indefinitely",
						"Store session state only on a single server's local memory",
					})
					_, _ = client.QuizQuestion.CreateOne(
						db.QuizQuestion.Quiz.Link(db.Quiz.ID.Equals(q.ID)),
						db.QuizQuestion.Prompt.Set(fmt.Sprintf("Which architecture decision best supports '%s' at high scale?", modTitle)),
						db.QuizQuestion.Options.Set(db.JSON(opts1)),
						db.QuizQuestion.CorrectIndex.Set(0),
						db.QuizQuestion.Explanation.Set("Caching, pooling, and replicas eliminate single-node bottlenecks while keeping stateless services horizontally scalable."),
						db.QuizQuestion.OrderIndex.Set(1),
					).Exec(ctx)

					opts2, _ := json.Marshal([]string{
						"No observability needed until an outage occurs",
						"Combine circuit breakers, bounded retries with jitter, and golden-signal monitoring",
						"Run every service on a single AZ to save cost regardless of SLA",
						"Skip idempotency keys on mutating endpoints",
					})
					_, _ = client.QuizQuestion.CreateOne(
						db.QuizQuestion.Quiz.Link(db.Quiz.ID.Equals(q.ID)),
						db.QuizQuestion.Prompt.Set("How should production systems guard against cascading failures during partial outages?"),
						db.QuizQuestion.Options.Set(db.JSON(opts2)),
						db.QuizQuestion.CorrectIndex.Set(1),
						db.QuizQuestion.Explanation.Set("Circuit breakers and jittered retries prevent retry storms from turning partial slowdowns into full outages."),
						db.QuizQuestion.OrderIndex.Set(2),
					).Exec(ctx)
				}
			}

			// Enroll student in first 2 courses with sample progress
			if studentID != "" && cIdx < 2 && lIdx == 0 {
				_, _ = client.Enrollment.CreateOne(
					db.Enrollment.User.Link(db.User.ID.Equals(studentID)),
					db.Enrollment.Course.Link(db.Course.ID.Equals(createdCourse.ID)),
					db.Enrollment.ProgressPct.Set(28.5),
					db.Enrollment.LastLessonID.Set(lesson.ID),
				).Exec(ctx)
				_, _ = client.LessonProgress.CreateOne(
					db.LessonProgress.User.Link(db.User.ID.Equals(studentID)),
					db.LessonProgress.Lesson.Link(db.Lesson.ID.Equals(lesson.ID)),
					db.LessonProgress.Completed.Set(true),
				).Exec(ctx)
			}
		}
	}
}
