# SystemForge — System Design Engineering & Incident Simulation Platform

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Go](https://img.shields.io/badge/Go-1.27-00ADD8?logo=go&logoColor=white)](https://go.dev/)
[![Prisma](https://img.shields.io/badge/Prisma_Go-ORM-2D3748?logo=prisma)](https://github.com/steebchen/prisma-client-go)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React Flow](https://img.shields.io/badge/React_Flow-XYFlow-FF0072)](https://reactflow.dev/)

> **Design systems. Debug real failures. Engineer at scale.**
> A production-grade, full-stack System Design Engineering Academy combining an interactive **HLD Studio with Live Traffic Simulation**, **LLD & UML Studio**, **Deterministic Incident Simulation Lab**, **Top 100 Company-Tagged System Design Challenges**, **Structured Courses & Quizzes**, **AI Mock Interview Coach**, and an **Enterprise Role-Based Admin Console** — crafted with a unified **Day (Light) & Dark Mode** engineering UI.

### Project Topics & Tags
`system-design` · `distributed-systems` · `high-level-design` · `low-level-design` · `incident-simulation` · `nextjs` · `golang` · `prisma` · `postgresql` · `react-flow` · `tailwindcss` · `rbac` · `system-architecture` · `mock-interview` · `software-engineering`

---

## Visual Tour (Updated UI Screenshots)

### Landing Page — Dark Mode & Day (Light) Mode
> Editorial Swiss/architectural UI with custom geometric **SystemForge** brand mark, persistent Day/Dark mode, interactive live topology simulator (`Baseline`, `Cache Storm`, `Mitigated`), and a 4-studio workbench preview.

| Dark Mode | Day (Light) Mode |
| :---: | :---: |
| ![SystemForge Landing Page Dark](docs/images/landing.png) | ![SystemForge Landing Page Light](docs/images/landing-light.png) |

### Interactive HLD Studio — Live `Run` Simulation & Telemetry Console (Dark & Day Modes)
> Click **Run** (`⌘Enter`) to execute deterministic traffic & capacity simulation (`Normal 2.5k`, `Peak 15k`, `Spike 45k`, `Chaos Fault`, or `Custom RPS`), inspect live per-node RPS/latency/utilization overlays, use the **⌘K Command Palette**, **Capacity Sizing Calculator**, **Auto-Layout (`LR`/`TB`)**, **Starter Templates**, and export clean **PNG / SVG / PDF / JSON / Mermaid / Markdown**.

| Dark Mode (Live Run Active) | Day (Light) Mode (Live Run Active) |
| :---: | :---: |
| ![HLD Studio Dark Mode](docs/images/hld-studio.png) | ![HLD Studio Light Mode](docs/images/hld-studio-light.png) |

### Enterprise Admin & RBAC Console (`/admin`)
> Grouped sidebar navigation (*Operations*, *Catalog*, *Infrastructure*), hairline KPI strip, theme-aware 7-day activity chart, live Audit Trail, interactive PostgreSQL RBAC Permission Matrix, User & Subscription management, AI model configs, and Support Tickets.
![Admin Console](docs/images/admin-console.png)

### Learner Engineering Dashboard (`/dashboard`)
![Learner Dashboard](docs/images/dashboard.png)

### Top 100 System Design Problems (Company & Category Tagged)
![Top 100 System Design Problems](docs/images/top100-problems.png)

### Real-World Incident Simulation Lab (15 Production Outage Scenarios)
![Incident Simulation Lab](docs/images/incident-lab.png)

### Low-Level Design (LLD) & UML Class Studio (`/lld`)
![LLD UML Studio](docs/images/lld-studio.png)

### Structured Courses & Learning Academy (8 Courses, 56 Lessons, 32 Quizzes)
![Courses Academy](docs/images/courses.png)

### AI Mock System Design Interview & Architecture Coach (`/interview`)
![AI Mock Interview](docs/images/ai-interview.png)

### Instant 1-Click Demo Role Login (`/login`)
![Demo Login & Roles](docs/images/login-demo.png)

---

## Core Modules & Features

1. **Interactive HLD Studio & Live Simulation Runner (`/studio`)**
   - **Live `Run` Button (`⌘/Ctrl + Enter`) & Telemetry Console**: Deterministic topological traffic simulator with load profiles (`Normal · 2.5k RPS`, `Peak · 15k RPS`, `Spike · 45k RPS`, `Chaos · Node Fault`, and `Custom RPS`). Models replicas, Redis cache read offload, PostgreSQL read replicas/sharding, Kafka partitions, diamond-DAG traffic conservation, and out-of-band observability sidecars.
   - **Inline Canvas Telemetry & Bottom Console**: Displays live per-node RPS, p95 latency, utilization bars, health rings, animated load-colored edges, estimated monthly cloud cost, filterable trace logs, and one-click bottleneck locate.
   - **Professional Diagramming Toolkit**:
     - **Quick-Add Command Palette (`⌘K` / `/`)** for keyboard-first component insertion, template loading, and actions.
     - **Back-of-the-Envelope Capacity Estimator (`Sizing` tab)**: Compute Avg/Peak QPS, Bandwidth, Storage TB, and Hot Cache RAM from DAU, with one-click **Simulate Peak RPS**.
     - **Topological Auto-Layout (`LR` / `TB`)**, **Starter Templates**, **Multi-Select Alignment & Distribution Bar**, **Select (`V`) / Pan (`H`)**, **Snap-to-Grid (`16px`)**, **Grid Switcher** (Dots / Lines / Clean), **Undoable Clear Canvas**, **Focus Mode (`⌘\`)**, and **Keyboard Shortcuts (`?`)**.
   - **Deterministic Architecture Validator (`POST /api/v1/studio/validate`)** with offline local fallback detecting SPOFs, missing caching, missing load balancing, direct Client→DB edges, missing observability, and orphan components.
   - **Publication-Grade Exports**: Clean UI-free **PNG, SVG, PDF**, **JSON Import/Export**, **Copy Mermaid (`flowchart LR` / `classDiagram`)**, and **Markdown Design Doc (`.md`)**.

2. **Full-App Persistent Day (Light) & Dark Mode**
   - Seamless, zero-flash **Day & Dark Mode** persisted in `localStorage` (`sf-theme`) with OS preference detection across all 23 routes, including Landing, HLD/LLD Studios, React Flow canvas/minimap/controls, Admin Console, Recharts graphs, and Auth flows.
   - Custom geometric **SystemForge** SVG brand mark in the navbar, footer, and Chrome browser tab (`icon.svg` + `apple-icon`).

3. **Low-Level Design & UML Studio (`/lld`)**
   - UML Class / Interface / Abstract / Enum editor with Inheritance, Composition, Aggregation, Association, and Implements edges, plus live **Run** SOLID & unimplemented-interface contract verification.
   - SOLID principles & Design Pattern library + LLD problems with TypeScript, Go, Python, and Java code examples.

4. **Real-World Incident Simulation Lab (`/incidents`)**
   - 15 deterministic outage scenarios (Database Overload, Redis Cache Failure, API Gateway Bottleneck, Flash-Sale Traffic Spike, Kafka Consumer Lag, Replication Lag, Regional Outage, Cross-AZ Latency, OOM, Payment Outage, Distributed Lock Contention, Queue Backlog, CDN Failure, Cascading Failure, L7 DDoS).
   - Live service-health topology, theme-aware Recharts telemetry graphs, streaming logs, remediation controls, and post-mortem evaluation scorecards.

5. **Top 100 System Design Problems (`/problems`)**
   - **100 curated HLD (78) & LLD (22) challenges** ranked `#1..#100`, organized by category and tagged with top engineering companies (`Google`, `Meta`, `Amazon`, `Netflix`, `Uber`, `Stripe`, `Microsoft`, `Apple`, `Cloudflare`, `Datadog`, `OpenAI`, `Airbnb`, `LinkedIn`, `Discord`, `Spotify`).
   - Progressive hint system, embedded Studio canvas with full Run & Sizing tools, personal notes, bookmarks, and official reference editorials.

6. **Courses & Instructor Studio (`/learn`, `/courses`, `/instructor`)**
   - 8 structured courses, 56 lessons, and 32 checkpoint quizzes with enrollment tracking, lesson notes/bookmarks, certificates, and an Instructor Course Authoring Studio.

7. **AI Mock Interview & Assistant (`/interview`)**
   - 10 company-calibrated interview loops with live countdown timer, capacity estimator, stage progression, dialogue, embedded canvas, and 9-axis scorecard.
   - Supports OpenAI (`OPENAI_API_KEY`) or Gemini (`GEMINI_API_KEY`), with transparent fallback to the **Deterministic Architecture Analyzer** (`providerMode: "DETERMINISTIC"`).

8. **Enterprise Role-Based Admin & Super Admin Console (`/admin`)**
   - Grouped sidebar layout (*Operations*, *Catalog*, *Infrastructure*) with interactive **RBAC Permission Matrix** across `USER`, `PREMIUM_USER`, `INSTRUCTOR`, `ADMIN`, and `SUPER_ADMIN`.
   - User management (search, filter, role assignment, subscription grants `FREE`/`PRO`/`TEAM`, suspend/reactivate, activity inspector), Course/Problem/Incident builders & publish toggles, AI provider/prompt configuration, Coupons, Announcements, Support Tickets, Billing/Payments, and Audit Logs.

---

## Architecture & Repository Structure

```text
system-design-FullStack/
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
│   │   ├── studio/              # 30+ HLD/LLD components, validation engine, versioning & tests
│   │   └── user/                # User domain CRUD
│   ├── pkg/                     # Config, errors, JWT, Pino-style logger, RBAC/Auth/CORS
│   ├── prisma/schema.prisma     # Full relational + JSONB PostgreSQL schema
│   └── .env.example             # Backend environment template
├── frontend/                    # Next.js 15 App Router frontend
│   ├── src/app/                 # All 23 routes + custom icon.svg & apple-icon.tsx
│   ├── src/components/
│   │   ├── admin/               # RBAC matrix, Content & Platform admin tabs
│   │   ├── landing/             # Interactive hero topology simulator, 4-studio workbench, FAQ
│   │   ├── layout/              # Theme-aware Navbar & Footer with BrandLogo
│   │   ├── studio/              # ArchitectureStudio, RunConsole, simulation-engine, layout-utils,
│   │   │                        # capacity-estimator, mermaid-export, templates, fallback-catalog,
│   │   │                        # & __tests__/studio.test.ts
│   │   └── ui/                  # Day/Dark primitives & custom geometric BrandLogo
│   ├── src/lib/                 # Typed API client, Prisma JSON hydration, types
│   ├── src/store/               # Zustand auth, theme (Day/Dark), & toast stores
│   └── next.config.ts           # Isolated .next (dev) vs .next-prod (build) output dirs
├── docs/images/                 # Up-to-date Retina UI screenshots (Dark & Day modes)
├── scripts/run-all.mjs          # Cross-platform single-command orchestrator
├── package.json                 # Root monorepo scripts (`dev`, `setup`, `build`, `start`, `test`)
├── Makefile                     # Root Make targets
├── dev.ps1                      # Windows PowerShell single-command launcher
└── README.md
```

---

## Prerequisites

- **Go**: `1.22+` (verified on `go1.27.1`)
- **Node.js**: `20.12+` (verified on `v24.16.0`)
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
Optional (defaults to `http://localhost:8080/api/v1`):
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
# Run Go backend tests + Frontend Studio unit tests + TypeScript & ESLint checks
npm run test
```
