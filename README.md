# SystemForge — System Design Engineering & Incident Simulation Platform

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Go](https://img.shields.io/badge/Go-1.27-00ADD8?logo=go&logoColor=white)](https://go.dev/)
[![Prisma](https://img.shields.io/badge/Prisma_Go-ORM-2D3748?logo=prisma)](https://github.com/steebchen/prisma-client-go)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React Flow](https://img.shields.io/badge/React_Flow-XYFlow-FF0072)](https://reactflow.dev/)

> **Design Systems. Understand Failures. Engineer at Scale.**
> A production-grade, full-stack System Design Engineering Academy combining an interactive **HLD Studio**, **LLD & UML Studio**, **Deterministic Incident Simulation Lab**, **Top 100 Company-Tagged System Design Challenges**, **Structured Courses & Quizzes**, **AI Mock Interview Coach**, and a **Role-Based Admin Console**.

### Project Topics & Tags
`system-design` · `distributed-systems` · `high-level-design` · `low-level-design` · `incident-simulation` · `nextjs` · `golang` · `prisma` · `postgresql` · `react-flow` · `tailwindcss` · `rbac` · `system-architecture` · `mock-interview` · `software-engineering`

---

## Visual Tour (Live Application Screenshots)

### Landing Page & Live Simulation Preview
![SystemForge Landing Page](docs/images/landing.png)

### Interactive High-Level Design (HLD) Studio
> Drag-and-drop 30+ components, edit Redis/DB/Gateway properties, manage layers, detect SPOFs deterministically, version snapshots, and export PNG / SVG / PDF / JSON.
![HLD Architecture Studio](docs/images/hld-studio.png)

### Top 100 System Design Problems (Category & Company Tagged: Google, Meta, Amazon, Netflix, Uber, Stripe, OpenAI...)
![Top 100 System Design Problems](docs/images/top100-problems.png)

### Real-World Incident Simulation Lab (15 Production Outage Scenarios)
![Incident Simulation Lab](docs/images/incident-lab.png)

### Low-Level Design (LLD) & UML Class Studio
![LLD UML Studio](docs/images/lld-studio.png)

### Structured Courses & Learning Academy (8 Courses, 56 Lessons, 32 Quizzes)
![Courses Academy](docs/images/courses.png)

### AI Mock System Design Interview & Architecture Coach
![AI Mock Interview](docs/images/ai-interview.png)

### Instant 1-Click Demo Dashboard & Role Login
![Demo Login & Roles](docs/images/login-demo.png)

---

## Core Modules & Features

1. **Interactive HLD Studio (`/studio`)**
   - React Flow (`@xyflow/react`) canvas with 30+ searchable infrastructure, database, messaging, storage, architecture, observability, and cloud components.
   - Drag-and-drop & click-to-add, directional animated protocol edges, multi-layer visibility, resizable VPC/service boundary groups, sticky-note annotations, undo/redo (`Ctrl+Z`/`Ctrl+Y`), copy/paste (`Ctrl+C`/`Ctrl+V`), right-click context menu, autosave, and snapshot version restore.
   - Dynamic Component Inspector (Redis cache strategy, eviction policy, TTL, replication, persistence, DB read replicas & pooling).
   - Deterministic Architecture Validator (`POST /api/v1/studio/validate`) detecting SPOFs, missing caching, missing load balancing, direct Client→DB edges, missing observability, and orphan components.
   - Export diagrams as **PNG, SVG, PDF, and JSON**, plus **JSON Import**.

2. **Low-Level Design & UML Studio (`/lld`)**
   - UML Class / Interface / Abstract / Enum editor with Inheritance, Composition, Aggregation, Association, and Implements edges.
   - SOLID principles & Design Pattern library + LLD problems with TypeScript, Go, Python, and Java code examples.

3. **Real-World Incident Simulation Lab (`/incidents`)**
   - 15 deterministic outage scenarios (Database Overload, Redis Cache Failure, API Gateway Bottleneck, Flash-Sale Traffic Spike, Kafka Consumer Lag, Replication Lag, Regional Outage, Cross-AZ Latency, OOM, Payment Outage, Distributed Lock Contention, Queue Backlog, CDN Failure, Cascading Failure, L7 DDoS).
   - Live service-health topology, Recharts telemetry graphs (throughput, p95 latency, error rate, DB pool %, cache hit ratio), streaming logs, remediation controls, and post-mortem evaluation scorecards..

4. **Top 100 System Design Problems (`/problems`)**
   - **100 curated HLD (78) & LLD (22) challenges** ranked `#1..#100`, organized by category and tagged with top engineering companies (`Google`, `Meta`, `Amazon`, `Netflix`, `Uber`, `Stripe`, `Microsoft`, `Apple`, `Cloudflare`, `Datadog`, `OpenAI`, `Airbnb`, `LinkedIn`, `Discord`, `Spotify`).
   - Progressive hint system (with score penalty tracking), embedded Studio canvas submission & grading, personal notes, bookmarks, and reference editorials.

5. **Courses & Instructor Studio (`/learn`, `/courses`, `/instructor`)**
   - 8 structured courses, 56 lessons, and 32 checkpoint quizzes with enrollment tracking, lesson notes/bookmarks, certificates, and an Instructor Course Authoring Studio.

6. **AI Mock Interview & Assistant (`/interview`)**
   - 10 company-calibrated interview loops with live countdown timer, capacity estimator, stage progression, dialogue, embedded canvas, and 9-axis scorecard.
   - Supports OpenAI (`OPENAI_API_KEY`) or Gemini (`GEMINI_API_KEY`), with transparent fallback to the **Deterministic Architecture Analyzer** (`providerMode: "DETERMINISTIC"`).

7. **Role-Based Admin & Super Admin Console (`/admin`)**
   - Interactive **RBAC Permission Matrix** across `USER`, `PREMIUM_USER`, `INSTRUCTOR`, `ADMIN`, and `SUPER_ADMIN` with 14+ seeded permissions and Super Admin protection boundaries.
   - User management (search, filter, role assignment, subscription grants `FREE`/`PRO`/`TEAM`, suspend/reactivate, activity inspector), Course/Problem/Incident builders & publish toggles, AI provider/prompt configuration, Coupons, Announcements, Support Tickets, Billing/Payments, and Audit Logs.

---

## Architecture & Repository Structure

```text
System Design- FullStack/
├── backend-Go/                  # Modular Go REST API (Chi + Prisma ORM)
│   ├── cmd/server/main.go       # Server entrypoint & graceful shutdown
│   ├── internal/
│   │   ├── admin/               # Admin Console, RBAC Matrix, Billing, Audit Logs
│   │   ├── ai/                  # OpenAI / Gemini + Deterministic Architecture Engine
│   │   ├── auth/                # Dual-token JWT, rotation, reset, email verify, Google OAuth
│   │   ├── community/           # Discussions, comments, upvotes, leaderboard, achievements
│   │   ├── course/              # Courses, sections, lessons, quizzes, instructor tools
│   │   ├── dashboard/           # Learner KPIs, 7-day activity, platform stats
│   │   ├── database/            # Prisma client wrapper & generated db package
│   │   ├── interview/           # 10 FAANG mock interview loops & 9-axis scorecards
│   │   ├── problem/             # Top 100 HLD & LLD problems, hints, notes, submissions
│   │   ├── profile/             # User profiles, public /u/[username], notifications
│   │   ├── router/              # Global Chi router & /api/v1 module registration
│   │   ├── seed/                # Idempotent Top 100, Courses, Incidents & RBAC seeder
│   │   ├── simulation/          # Deterministic 15-scenario Incident Simulation Engine
│   │   ├── studio/              # 30+ HLD/LLD components, validation engine, versioning
│   │   └── user/                # User domain CRUD
│   ├── pkg/                     # Config, errors, JWT, Pino-style logger, RBAC/Auth/CORS
│   ├── prisma/schema.prisma     # Full relational + JSONB PostgreSQL schema
│   └── .env.example             # Backend environment template
├── frontend/                    # Next.js 15 App Router frontend
│   ├── src/app/                 # All 22 routes (Studio, LLD, Incidents, Problems, Admin...)
│   ├── src/components/          # Reusable UI primitives, Studio canvas, Admin tabs
│   ├── src/lib/                 # Typed API client, Prisma JSON hydration, types
│   ├── src/store/               # Zustand auth & toast stores
│   └── .env.example             # Frontend environment template
├── docs/images/                 # Application screenshots
├── scripts/run-all.mjs          # Cross-platform single-command orchestrator
├── package.json                 # Root scripts (`npm run dev`, `build`, `start`, `test`)
├── Makefile                     # Root Make targets
├── dev.ps1                      # Windows PowerShell single-command launcher
└── README.md
```

---

## Prerequisites

- **Go**: `1.22+` (verified on `go1.27.0`)
- **Node.js**: `20.12+`
- **npm**: `10+`
- **PostgreSQL**: Local PostgreSQL 15+ or Neon PostgreSQL

---

## Environment Configuration

### 1. Backend (`backend-Go/.env`)
Copy `backend-Go/.env.example` to `backend-Go/.env`:
- `PORT=8080`
- `ENV=development`
- `FRONTEND_URL=http://localhost:3000`
- `CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000`
- `DATABASE_URL="postgresql://..."` (`&pgbouncer=true` is auto-appended for Neon `-pooler` URLs)
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `AUTH_TOKEN_SECRET`, `COOKIE_SECRET` (min 32 chars each)
- `AUTH_TOKEN_TRANSPORT=cookie`
- `AI_DEFAULT_PROVIDER=DETERMINISTIC` (or `OPENAI` / `GEMINI` with `OPENAI_API_KEY` / `GEMINI_API_KEY`)

### 2. Frontend (`frontend/.env.local`)
Copy `frontend/.env.example` to `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_APP_NAME=SystemForge
```

---

## Whole Project Setup & Single-Command Run

### 1. First-Time Setup (Install deps, generate Prisma Go client, sync PostgreSQL)
```bash
npm run setup
```

### 2. Run Frontend + Backend with ONE Command (Development)
```bash
npm run dev
```
*(Or `.\dev.ps1` on PowerShell, or `make dev`.)*

### 3. Production Build & Single-Command Start
```bash
npm run build
npm run start
```

- **Frontend Web App**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8080](http://localhost:8080) (`/health` for health check)

---

## Demo & Admin Credentials (Seeded Automatically)

Password for all pre-seeded accounts: `Password123!`

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Demo Student (`USER`)** | `student@systemforge.dev` | `Password123!` | 1-click preview on `/dashboard` & `/login` |
| **Demo Instructor (`INSTRUCTOR`)** | `instructor@systemforge.dev` | `Password123!` | Learner features + `/instructor` Course Studio |
| **Admin (`ADMIN`)** | `admin@systemforge.dev` | `Password123!` | Full `/admin` console & standard RBAC |
| **Super Admin (`SUPER_ADMIN`)** | `superadmin@systemforge.dev` | `Password123!` | Unrestricted `/admin` + `ADMIN`/`SUPER_ADMIN` RBAC policies |

---

## Testing & Verification

```bash
# Run Go backend tests + Frontend TypeScript & ESLint checks
npm run test
```
