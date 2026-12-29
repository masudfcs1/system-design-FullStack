"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Gauge,
  GraduationCap,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroArchitecturePreview } from "@/components/landing/hero-canvas";
import { PlatformShowcase } from "@/components/landing/platform-showcase";
import { FaqAccordion } from "@/components/landing/faq-accordion";
import { Badge, Button, DifficultyBadge, Skeleton } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface PlatformStats {
  hldProblems: number;
  lldProblems: number;
  incidentScenarios: number;
  courses: number;
  engineers: number;
}

interface ProblemSummary {
  id: string;
  slug: string;
  title: string;
  kind: string;
  difficulty: string;
  category: string;
  summary: string;
  xpReward: number;
}

interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  difficulty: string;
  estimatedHours: number;
  lessonCount: number;
  instructorName: string;
}

const ENGINEERING_TOPICS = [
  "Consistent Hashing",
  "Multi-Region Active-Active",
  "Cache Stampede Mitigation",
  "CQRS & Event Sourcing",
  "Distributed Rate Limiting",
  "Kafka Partitioning & Lag",
  "Database Sharding",
  "Circuit Breakers & Bulkheads",
  "Write-Ahead Logging",
  "Zero-Downtime Migrations",
  "Raft Consensus",
  "OpenTelemetry & Tracing",
];

const LIFECYCLE_STEPS = [
  { num: "01", title: "Learn", desc: "Master distributed systems primitives & failure modes" },
  { num: "02", title: "Architect", desc: "Compose production topologies on the visual canvas" },
  { num: "03", title: "Validate", desc: "Run deterministic SPOF, scaling & security rules" },
  { num: "04", title: "Simulate", desc: "Inject traffic spikes, cache storms & DB locks" },
  { num: "05", title: "Debug", desc: "Inspect live telemetry & ship verified remediations" },
  { num: "06", title: "Interview", desc: "Benchmark against 9-axis Staff Engineer rubrics" },
];

const FALLBACK_PROBLEMS: ProblemSummary[] = [
  {
    id: "fallback-1",
    slug: "design-url-shortener",
    title: "Design a Global URL Shortener",
    kind: "HLD",
    difficulty: "EASY",
    category: "Core Systems",
    summary: "Architect a high-read, low-latency link redirection service handling 100M+ daily redirects with custom aliases and analytics.",
    xpReward: 150,
  },
  {
    id: "fallback-2",
    slug: "design-distributed-rate-limiter",
    title: "Design a Distributed Rate Limiter",
    kind: "HLD",
    difficulty: "MEDIUM",
    category: "Edge & Reliability",
    summary: "Build an edge-enforced sliding window and token bucket limiter across multi-region API gateways with sub-5ms overhead.",
    xpReward: 250,
  },
  {
    id: "fallback-3",
    slug: "design-payment-ledger",
    title: "Design an Idempotent Payment Gateway",
    kind: "HLD",
    difficulty: "HARD",
    category: "FinTech & Consistency",
    summary: "Guarantee exactly-once settlement, double-entry ledger integrity, and resilient PSP failover under partial network partitions.",
    xpReward: 400,
  },
  {
    id: "fallback-4",
    slug: "design-news-feed",
    title: "Design a Real-Time Social Feed",
    kind: "HLD",
    difficulty: "MEDIUM",
    category: "Social & Fan-Out",
    summary: "Balance fan-out-on-write and fan-out-on-read hybrid pipelines for millions of users and high-follower celebrity accounts.",
    xpReward: 300,
  },
  {
    id: "fallback-5",
    slug: "design-ride-matching",
    title: "Design a Geo-Spatial Ride Dispatch Engine",
    kind: "HLD",
    difficulty: "HARD",
    category: "Real-Time & Geo",
    summary: "Index live driver locations with H3/QuadTrees, match riders with sub-second ETA accuracy, and handle surge pricing bursts.",
    xpReward: 420,
  },
  {
    id: "fallback-6",
    slug: "design-notification-platform",
    title: "Design a Multi-Channel Notification Platform",
    kind: "HLD",
    difficulty: "MEDIUM",
    category: "Event-Driven",
    summary: "Orchestrate prioritized push, SMS, and email delivery with dead-letter queues, user preference throttling, and delivery tracking.",
    xpReward: 260,
  },
];

const FALLBACK_COURSES: CourseSummary[] = [
  {
    id: "course-1",
    slug: "distributed-systems-foundations",
    title: "Distributed Systems Foundations",
    subtitle: "Replication, partitioning, consensus, clocks, and real-world CAP trade-offs.",
    category: "Architecture",
    difficulty: "MEDIUM",
    estimatedHours: 8,
    lessonCount: 12,
    instructorName: "Principal Staff Team",
  },
  {
    id: "course-2",
    slug: "production-incident-engineering",
    title: "Production Incident Engineering",
    subtitle: "Diagnose cascading failures, connection storms, and queue backpressure under pressure.",
    category: "Reliability",
    difficulty: "HARD",
    estimatedHours: 6,
    lessonCount: 9,
    instructorName: "SRE Lead",
  },
  {
    id: "course-3",
    slug: "high-throughput-data-pipelines",
    title: "High-Throughput Data & Caching",
    subtitle: "Redis topologies, Kafka partitioning, CQRS, and hot-key mitigation patterns.",
    category: "Data Systems",
    difficulty: "MEDIUM",
    estimatedHours: 7,
    lessonCount: 10,
    instructorName: "Data Architect",
  },
  {
    id: "course-4",
    slug: "staff-system-design-interviews",
    title: "Staff System Design Interviews",
    subtitle: "Capacity estimation, trade-off framing, and deep-dive communication frameworks.",
    category: "Interviews",
    difficulty: "HARD",
    estimatedHours: 5,
    lessonCount: 8,
    instructorName: "Hiring Committee",
  },
];

const TESTIMONIALS = [
  {
    initials: "ML",
    author: "Marcus Lin",
    role: "Demo Senior Backend Engineer",
    outcome: "Cleared L6 System Design",
    quote:
      "Practicing the Cache Eviction Storm and Kafka Consumer Lag labs made discussing failure modes and trade-offs in my Staff interview feel second nature.",
  },
  {
    initials: "PN",
    author: "Priya Nair",
    role: "Demo Platform Architect",
    outcome: "Zero-SPOF Topologies",
    quote:
      "Having deterministic SPOF warnings and bottleneck analysis directly on the canvas exposed blind spots I didn't realize I had in multi-region designs.",
  },
  {
    initials: "DK",
    author: "David Kim",
    role: "Demo Staff SRE",
    outcome: "40% Faster Incident Triage",
    quote:
      "The Incident Simulation Lab bridges the gap between textbook architecture diagrams and the messy reality of saturated DB pools and p95 latency spikes.",
  },
];

export default function LandingPage() {
  const [difficultyFilter, setDifficultyFilter] = useState<string>("ALL");

  const { data: stats } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: () => apiFetch<PlatformStats>("/platform/stats"),
    retry: 1,
  });

  const { data: problems, isLoading: problemsLoading } = useQuery({
    queryKey: ["landing-problems"],
    queryFn: () => apiFetch<ProblemSummary[]>("/problems?kind=HLD"),
    retry: 1,
  });

  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ["landing-courses"],
    queryFn: () => apiFetch<CourseSummary[]>("/courses"),
    retry: 1,
  });

  const activeProblems = useMemo(() => {
    const source = problems && problems.length > 0 ? problems : FALLBACK_PROBLEMS;
    const filtered =
      difficultyFilter === "ALL"
        ? source
        : source.filter((p) => p.difficulty?.toUpperCase() === difficultyFilter);
    return filtered.slice(0, 6);
  }, [problems, difficultyFilter]);

  const featuredCourses = useMemo(() => {
    const source = courses && courses.length > 0 ? courses : FALLBACK_COURSES;
    return source.slice(0, 4);
  }, [courses]);

  return (
    <div className="min-h-screen flex flex-col bg-[#050811] text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200">
      <Navbar />

      <main className="flex-1">
        {/* ================= HERO SECTION ================= */}
        <section className="relative overflow-hidden border-b border-white/[0.07] pt-14 pb-20 lg:pt-20 lg:pb-28">
          {/* Layered atmospheric background */}
          <div className="pointer-events-none absolute inset-0 bg-grid-engineering opacity-40" />
          <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[540px] w-[1080px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),rgba(56,189,248,0.06)_45%,transparent_72%)] blur-2xl" />
          <div className="pointer-events-none absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[#050811] to-transparent" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Narrative Column */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="lg:col-span-6 space-y-7"
              >
                <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-500/25 bg-indigo-500/[0.08] px-3.5 py-1.5 backdrop-blur-md">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  <span className="text-xs font-medium tracking-wide text-indigo-200">
                    HLD Studio • LLD UML • Live Incident Lab
                  </span>
                </div>

                <div className="space-y-4">
                  <h1 className="text-4xl sm:text-5xl lg:text-[3.45rem] font-bold tracking-[-0.03em] text-white leading-[1.07]">
                    Design Systems.{" "}
                    <span className="block bg-gradient-to-r from-indigo-400 via-sky-300 to-cyan-300 bg-clip-text text-transparent">
                      Understand Failures.
                    </span>{" "}
                    Engineer at Scale.
                  </h1>

                  <p className="text-base sm:text-[17px] text-slate-400 leading-relaxed max-w-xl">
                    An interactive engineering academy where developers architect
                    distributed systems on a live canvas, diagnose simulated
                    production outages, and prepare for Staff-level interviews.
                  </p>
                </div>

                {/* Primary & Secondary Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/studio">
                    <Button
                      size="lg"
                      className="h-12 px-6 bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 hover:from-indigo-500 hover:to-blue-500 border-indigo-400/40 shadow-[0_10px_30px_-8px_rgba(99,102,241,0.65)] text-sm font-semibold"
                    >
                      Launch HLD Studio
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/incidents">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="h-12 px-5 bg-white/[0.05] hover:bg-white/[0.09] border-white/[0.12] text-slate-100"
                    >
                      <ShieldAlert className="h-4 w-4 text-rose-400" />
                      Try Incident Lab
                    </Button>
                  </Link>
                  <Link
                    href="/problems"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
                  >
                    Explore Challenges
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Live Platform Metrics Strip */}
                <div className="pt-6 border-t border-white/[0.08]">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                    {[
                      {
                        value: stats?.hldProblems ?? 15,
                        suffix: "+",
                        label: "HLD Challenges",
                      },
                      {
                        value: stats?.lldProblems ?? 12,
                        suffix: "+",
                        label: "LLD UML Labs",
                      },
                      {
                        value: stats?.incidentScenarios ?? 15,
                        suffix: "+",
                        label: "Live Incidents",
                      },
                      {
                        value: stats?.courses ?? 8,
                        suffix: "",
                        label: "Deep Courses",
                      },
                    ].map((metric) => (
                      <div key={metric.label} className="space-y-0.5">
                        <div className="text-2xl sm:text-[26px] font-bold tracking-tight text-white font-mono tabular-nums">
                          {metric.value}
                          <span className="text-indigo-400">{metric.suffix}</span>
                        </div>
                        <div className="text-xs font-medium text-slate-400">
                          {metric.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Right Interactive Simulator Column */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
                className="lg:col-span-6"
              >
                <HeroArchitecturePreview />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ================= TECHNICAL CAPABILITIES MARQUEE ================= */}
        <section className="relative border-b border-white/[0.06] bg-[#070b16] py-5 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#070b16] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#070b16] to-transparent" />

          <div className="flex w-max animate-marquee items-center gap-3">
            {[...ENGINEERING_TOPICS, ...ENGINEERING_TOPICS].map((topic, idx) => (
              <div
                key={`${topic}-${idx}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.025] px-4 py-1.5 text-xs font-medium text-slate-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400/80" />
                {topic}
              </div>
            ))}
          </div>
        </section>

        {/* ================= INTERACTIVE PLATFORM WORKBENCH ================= */}
        <section className="relative py-20 lg:py-24 border-b border-white/[0.07]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-400 mb-3">
                <Layers className="h-3.5 w-3.5" />
                Unified Engineering Workbench
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                Four specialized studios. One cohesive architecture workflow.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-400 leading-relaxed">
                Move seamlessly from high-level architecture design to production
                outage triage, object-oriented UML modeling, and Staff-level mock
                interviews.
              </p>
            </div>

            <PlatformShowcase />
          </div>
        </section>

        {/* ================= ENGINEERING LIFECYCLE & BENTO ================= */}
        <section className="relative py-20 lg:py-24 border-b border-white/[0.07] bg-[#070b16]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400 mb-3">
                  <Cpu className="h-3.5 w-3.5" />
                  The Engineering Feedback Loop
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                  Built for deliberate systems practice
                </h2>
              </div>
              <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                LEARN → ARCHITECT → VALIDATE → SIMULATE → DEBUG → INTERVIEW
              </p>
            </div>

            {/* 6-Step Horizontal Progression */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-8">
              {LIFECYCLE_STEPS.map((item) => (
                <div
                  key={item.num}
                  className="group relative rounded-2xl border border-white/[0.07] bg-[#0b1121]/90 p-4 hover:border-indigo-500/35 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-indigo-400">
                      {item.num}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-700 group-hover:bg-indigo-400 transition-colors" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* 3-Column Bento Highlights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0d1528] to-[#090e1c] p-6">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">
                  Deterministic Go Validation Engine
                </h3>
                <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-slate-400">
                  Instant, reproducible checks for single points of failure, missing
                  rate limits, hot-partition risks, and uncached read paths—zero
                  hallucinations.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0d1528] to-[#090e1c] p-6">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
                  <Gauge className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">
                  Real Telemetry, Not Multiple Choice
                </h3>
                <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-slate-400">
                  Every incident updates live RPS, p95 latency, DB pool saturation,
                  and structured logs as you apply fixes and watch SLOs recover.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0d1528] to-[#090e1c] p-6">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
                  <Trophy className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">
                  Gamified Mastery & Leaderboards
                </h3>
                <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-slate-400">
                  Earn XP for clean architectures, fast incident MTTRs, and passing
                  checkpoint quizzes while tracking your skill progression over time.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= FEATURED CHALLENGES ================= */}
        <section className="py-20 lg:py-24 border-b border-white/[0.07]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-400 mb-3">
                  <Terminal className="h-3.5 w-3.5" />
                  Hands-On Problem Library
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                  Featured System Design Challenges
                </h2>
                <p className="mt-2 text-sm text-slate-400 max-w-xl">
                  LeetCode-style architecture workspaces with progressive hints,
                  capacity estimation prompts, automated scoring, and official editorials.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Interactive Difficulty Filter */}
                <div className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#0a1020] p-1">
                  {["ALL", "EASY", "MEDIUM", "HARD"].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficultyFilter(level)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold tracking-wide transition-all cursor-pointer ${
                        difficultyFilter === level
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {level === "ALL" ? "All" : level}
                    </button>
                  ))}
                </div>

                <Link href="/problems">
                  <Button variant="outline" size="sm" className="h-9 border-white/[0.12]">
                    View All Problems
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {problemsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/[0.07] bg-[#0b1121] p-6 space-y-4"
                  >
                    <div className="flex justify-between">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeProblems.map((p) => (
                  <Link key={p.id} href={`/problems/${p.slug}`} className="group">
                    <div className="h-full flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0a1020]/90 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:bg-[#0d152a] hover:shadow-[0_16px_40px_-16px_rgba(99,102,241,0.3)]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="info" className="rounded-full px-2.5">
                            {p.category}
                          </Badge>
                          <DifficultyBadge difficulty={p.difficulty} />
                        </div>

                        <h3 className="mt-4 text-base font-semibold text-white group-hover:text-indigo-300 transition-colors">
                          {p.title}
                        </h3>

                        <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-slate-400 line-clamp-2">
                          {p.summary}
                        </p>
                      </div>

                      <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-indigo-300">
                          <Zap className="h-3.5 w-3.5 text-amber-400" />
                          +{p.xpReward} XP
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-slate-300 group-hover:text-white transition-colors">
                          Solve in Studio
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================= STRUCTURED COURSES ================= */}
        <section className="py-20 lg:py-24 border-b border-white/[0.07] bg-[#070b16]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-400 mb-3">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Structured Curriculum
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                  Courses & Learning Paths
                </h2>
                <p className="mt-2 text-sm text-slate-400 max-w-xl">
                  56+ engineering lessons and 32+ interactive checkpoint quizzes
                  authored by principal architects and SRE leads.
                </p>
              </div>
              <Link href="/courses">
                <Button variant="outline" size="sm" className="h-9 border-white/[0.12]">
                  Browse Curriculum
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            {coursesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/[0.07] bg-[#0b1121] p-6 space-y-4"
                  >
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-4/5" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {featuredCourses.map((c, idx) => {
                  const accentTop = [
                    "from-indigo-500 to-blue-500",
                    "from-rose-500 to-amber-500",
                    "from-cyan-500 to-teal-500",
                    "from-violet-500 to-fuchsia-500",
                  ][idx % 4];
                  return (
                    <Link key={c.id} href={`/courses/${c.slug}`} className="group">
                      <div className="relative h-full flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1122] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-xl">
                        <div
                          className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accentTop} opacity-75 group-hover:opacity-100 transition-opacity`}
                        />
                        <div className="pt-1">
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="purple" className="rounded-full">
                              {c.category}
                            </Badge>
                            <DifficultyBadge difficulty={c.difficulty} />
                          </div>
                          <h3 className="mt-4 text-base font-semibold text-white group-hover:text-indigo-300 transition-colors">
                            {c.title}
                          </h3>
                          <p className="mt-2 text-xs leading-relaxed text-slate-400 line-clamp-2">
                            {c.subtitle}
                          </p>
                        </div>

                        <div className="mt-6 pt-3.5 border-t border-white/[0.07] space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                              {c.lessonCount} lessons
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-slate-500" />
                              {c.estimatedHours}h
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="truncate">{c.instructorName}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-indigo-300 transition-colors shrink-0" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ================= ENGINEER STORIES & FAQ ================= */}
        <section className="py-20 lg:py-24 border-b border-white/[0.07]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Testimonials */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-400">
                    Engineer Outcomes
                  </span>
                  <Badge className="rounded-full text-[10px]">Demo Stories</Badge>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white">
                  Built for engineers leveling up to Senior & Staff
                </h2>
              </div>

              <div className="space-y-4">
                {TESTIMONIALS.map((t) => (
                  <div
                    key={t.author}
                    className="rounded-2xl border border-white/[0.08] bg-[#0a1020]/90 p-5 transition-colors hover:border-white/[0.15]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-500/30 bg-indigo-500/15 font-mono text-xs font-bold text-indigo-300">
                          {t.initials}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {t.author}
                          </div>
                          <div className="text-[11px] text-slate-400">{t.role}</div>
                        </div>
                      </div>
                      <span className="hidden sm:inline-flex rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        {t.outcome}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Accordion FAQ */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400 mb-2">
                  Frequently Asked Questions
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white">
                  Everything you need to get started
                </h2>
              </div>

              <FaqAccordion />
            </div>
          </div>
        </section>

        {/* ================= FINAL HIGH-IMPACT CTA ================= */}
        <section className="py-20 lg:py-24 bg-[#050811]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-[#090f20] px-6 py-14 sm:px-12 sm:py-16 text-center shadow-[0_24px_80px_-20px_rgba(79,70,229,0.35)]">
              <div className="pointer-events-none absolute inset-0 bg-grid-engineering opacity-35" />
              <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[620px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.32),transparent_70%)] blur-2xl" />

              <div className="relative z-10 mx-auto max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-medium text-indigo-200 mb-5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Start Architecting in Seconds
                </div>

                <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white leading-tight">
                  Ready to engineer systems under real production pressure?
                </h2>
                <p className="mt-4 text-sm sm:text-base text-slate-400 leading-relaxed">
                  Create a free account or sign in immediately with one-click demo
                  accounts to unlock the HLD Studio, Incident Lab, and AI Mock Interviews.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Link href="/register">
                    <Button
                      size="lg"
                      className="h-12 px-7 bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 hover:from-indigo-500 hover:to-blue-500 shadow-[0_10px_30px_-8px_rgba(99,102,241,0.65)] font-semibold"
                    >
                      Create Free Account
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="h-12 px-6 bg-white/[0.06] hover:bg-white/[0.1] border-white/[0.14]"
                    >
                      Explore Demo Accounts
                    </Button>
                  </Link>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
                  {[
                    "One-click demo logins",
                    "Deterministic + AI reviews",
                    "Zero local setup required",
                  ].map((perk) => (
                    <span key={perk} className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      {perk}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
