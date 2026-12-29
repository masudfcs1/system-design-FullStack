"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  Gauge,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroArchitecturePreview } from "@/components/landing/hero-canvas";
import { PlatformShowcase } from "@/components/landing/platform-showcase";
import { FaqAccordion } from "@/components/landing/faq-accordion";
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

const DOMAIN_DISCIPLINES = [
  "Consistent Hashing",
  "Multi-Region Failover",
  "Cache Stampede Defense",
  "CQRS & Event Sourcing",
  "Distributed Rate Limiting",
  "Kafka Partitioning",
  "Database Sharding",
  "Circuit Breakers",
];

const LIFECYCLE_STEPS = [
  { num: "01", title: "Learn", desc: "Study distributed primitives, consensus, and failure modes." },
  { num: "02", title: "Architect", desc: "Wire real cloud components on an interactive canvas." },
  { num: "03", title: "Validate", desc: "Catch SPOFs, hot keys, and missing cache tiers automatically." },
  { num: "04", title: "Simulate", desc: "Inject traffic surges, cache storms, and pool saturation." },
  { num: "05", title: "Debug", desc: "Read live telemetry and apply verified remediations." },
  { num: "06", title: "Interview", desc: "Get graded against a 9-axis Staff Engineer rubric." },
];

const FALLBACK_PROBLEMS: ProblemSummary[] = [
  {
    id: "fallback-1",
    slug: "design-url-shortener",
    title: "Design a Global URL Shortener",
    kind: "HLD",
    difficulty: "EASY",
    category: "Core Systems",
    summary:
      "Architect a high-read, low-latency link redirection service handling 100M+ daily redirects with custom aliases and click analytics.",
    xpReward: 150,
  },
  {
    id: "fallback-2",
    slug: "design-distributed-rate-limiter",
    title: "Design a Distributed Rate Limiter",
    kind: "HLD",
    difficulty: "MEDIUM",
    category: "Edge & Reliability",
    summary:
      "Build an edge-enforced sliding window and token bucket limiter across multi-region API gateways with sub-5ms overhead.",
    xpReward: 250,
  },
  {
    id: "fallback-3",
    slug: "design-payment-ledger",
    title: "Design an Idempotent Payment Gateway",
    kind: "HLD",
    difficulty: "HARD",
    category: "FinTech",
    summary:
      "Guarantee exactly-once settlement, double-entry ledger integrity, and resilient PSP failover under partial network partitions.",
    xpReward: 400,
  },
  {
    id: "fallback-4",
    slug: "design-news-feed",
    title: "Design a Real-Time Social Feed",
    kind: "HLD",
    difficulty: "MEDIUM",
    category: "Social Systems",
    summary:
      "Balance fan-out-on-write and fan-out-on-read hybrid pipelines for millions of users and high-follower celebrity accounts.",
    xpReward: 300,
  },
  {
    id: "fallback-5",
    slug: "design-ride-matching",
    title: "Design a Geo-Spatial Ride Dispatch Engine",
    kind: "HLD",
    difficulty: "HARD",
    category: "Real-Time Geo",
    summary:
      "Index live driver locations with H3/QuadTrees, match riders with sub-second ETA accuracy, and handle surge pricing bursts.",
    xpReward: 420,
  },
  {
    id: "fallback-6",
    slug: "design-notification-platform",
    title: "Design a Multi-Channel Notification Platform",
    kind: "HLD",
    difficulty: "MEDIUM",
    category: "Event-Driven",
    summary:
      "Orchestrate prioritized push, SMS, and email delivery with dead-letter queues, user preference throttling, and delivery tracking.",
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
    subtitle: "Diagnose cascading failures, connection storms, and queue backpressure.",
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
    subtitle: "Capacity estimation, trade-off framing, and deep-dive communication.",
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
    outcome: "Cleared L6 Loop",
    quote:
      "Working through the Cache Eviction Storm and Kafka Lag drills made discussing failure modes and trade-offs in my Staff loop completely natural.",
  },
  {
    initials: "PN",
    author: "Priya Nair",
    role: "Demo Platform Architect",
    outcome: "Zero-SPOF Reviews",
    quote:
      "Deterministic SPOF checks right on the canvas caught subtle single-region bottlenecks I used to overlook when sketching on whiteboards.",
  },
  {
    initials: "DK",
    author: "David Kim",
    role: "Demo Staff SRE",
    outcome: "Faster Triage",
    quote:
      "The Incident Simulation Lab bridges the gap between neat architecture diagrams and the messy reality of saturated DB pools and p95 spikes.",
  },
];

function DifficultyTag({ difficulty }: { difficulty: string }) {
  const d = difficulty?.toUpperCase() || "MEDIUM";
  const styles: Record<string, string> = {
    EASY: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/25",
    MEDIUM: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/25",
    HARD: "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/25",
    EXPERT: "text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-500/10 dark:border-blue-500/25",
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide ${
        styles[d] ||
        "text-zinc-700 bg-zinc-100 border-zinc-200 dark:text-zinc-300 dark:bg-zinc-800 dark:border-zinc-700"
      }`}
    >
      {d}
    </span>
  );
}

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
    <div className="min-h-screen flex flex-col bg-[#fafafa] text-zinc-950 dark:bg-[#09090b] dark:text-zinc-50 selection:bg-blue-600/15 selection:text-blue-700 dark:selection:bg-blue-500/25 dark:selection:text-blue-200">
      <Navbar />

      <main className="flex-1">
        {/* ================= HERO ================= */}
        <section className="relative border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#09090b] overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-architectural-grid [mask-image:linear-gradient(to_bottom,black_35%,transparent_100%)]" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Editorial Copy */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="lg:col-span-6 space-y-7"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 px-3 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                  HLD Studio · LLD UML · Incident Simulation Lab
                </div>

                <div className="space-y-4">
                  <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-[-0.035em] text-zinc-950 dark:text-white leading-[1.06]">
                    Design systems.
                    <span className="block text-zinc-400 dark:text-zinc-500">
                      Debug real failures.
                    </span>
                    Engineer at scale.
                  </h1>

                  <p className="text-[15px] sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg">
                    A hands-on engineering academy where developers architect
                    distributed systems on a live canvas, triage simulated
                    production outages, and prepare for Staff-level interviews.
                  </p>
                </div>

                {/* High-Contrast Primary & Secondary Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/studio"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-zinc-950 px-5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors shadow-xs"
                  >
                    Launch HLD Studio
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/incidents"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 px-4 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    Try Incident Lab
                  </Link>
                  <Link
                    href="/problems"
                    className="inline-flex h-11 items-center gap-1 px-2 text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
                  >
                    Browse problems
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* Crisp Hairline Metric Strip */}
                <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800/80">
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                    {[
                      { value: stats?.hldProblems ?? 15, label: "HLD Challenges" },
                      { value: stats?.lldProblems ?? 12, label: "LLD UML Labs" },
                      { value: stats?.incidentScenarios ?? 15, label: "Incident Drills" },
                      { value: stats?.courses ?? 8, label: "Deep Courses" },
                    ].map((stat) => (
                      <div key={stat.label}>
                        <dt className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                          {stat.label}
                        </dt>
                        <dd className="mt-1 font-mono text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 tabular-nums">
                          {stat.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </motion.div>

              {/* Right Interactive Topology Canvas */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
                className="lg:col-span-6"
              >
                <HeroArchitecturePreview />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ================= DISCIPLINE INDEX STRIP ================= */}
        <section className="border-b border-zinc-200 dark:border-zinc-800/80 bg-[#fafafa] dark:bg-[#0c0c0f]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
                Core Domains
              </span>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {DOMAIN_DISCIPLINES.map((topic) => (
                  <span key={topic} className="whitespace-nowrap">
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================= 01 / PLATFORM WORKBENCH ================= */}
        <section className="py-20 lg:py-24 border-b border-zinc-200 dark:border-zinc-800/80 bg-[#fafafa] dark:bg-[#09090b]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-xl">
                <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-medium mb-2.5">
                  01 / Engineering Workbench
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
                  Four specialized studios in one workspace.
                </h2>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md">
                Move directly from architecture diagramming to live outage triage,
                UML class modeling, and Staff-level mock interviews.
              </p>
            </div>

            <PlatformShowcase />
          </div>
        </section>

        {/* ================= 02 / SYSTEM ENGINEERING LOOP ================= */}
        <section className="py-20 lg:py-24 border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0c0c0f]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-xl">
                <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-medium mb-2.5">
                  02 / Methodology
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
                  Built for deliberate systems practice.
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Learn → Architect → Validate → Simulate → Debug → Interview
              </span>
            </div>

            {/* Precision 1px Hairline Grid for 6 Steps */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#111114] overflow-hidden mb-8">
              {LIFECYCLE_STEPS.map((item) => (
                <div
                  key={item.num}
                  className="p-5 hover:bg-white dark:hover:bg-zinc-900/70 transition-colors"
                >
                  <div className="font-mono text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 mb-3">
                    {item.num}
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* 3-Column Architectural Guarantees */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
              <div className="p-6">
                <ShieldCheck className="h-5 w-5 text-zinc-900 dark:text-zinc-100 mb-4" />
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Deterministic Go Validation Engine
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Reproducible static checks for single points of failure, missing
                  rate limits, hot-partition risks, and uncached read paths—no AI
                  guesswork required.
                </p>
              </div>

              <div className="p-6">
                <Gauge className="h-5 w-5 text-zinc-900 dark:text-zinc-100 mb-4" />
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Real Telemetry, Not Multiple Choice
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Every incident recalculates RPS, p95 latency, DB pool saturation,
                  and structured logs as you deploy mitigations and watch SLOs recover.
                </p>
              </div>

              <div className="p-6">
                <Trophy className="h-5 w-5 text-zinc-900 dark:text-zinc-100 mb-4" />
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Measurable Progression &amp; XP
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Track solved HLD &amp; LLD problems, incident MTTRs, quiz scores,
                  and leaderboard standing across structured learning tracks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 03 / FEATURED CHALLENGES ================= */}
        <section className="py-20 lg:py-24 border-b border-zinc-200 dark:border-zinc-800/80 bg-[#fafafa] dark:bg-[#09090b]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-medium mb-2.5">
                  03 / Problem Library
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
                  System design challenges
                </h2>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-lg">
                  Interactive architecture workspaces with progressive hints,
                  capacity estimation prompts, automated checks, and official editorials.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5">
                  {["ALL", "EASY", "MEDIUM", "HARD"].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficultyFilter(level)}
                      className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        difficultyFilter === level
                          ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs"
                          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                      }`}
                    >
                      {level === "ALL" ? "All" : level}
                    </button>
                  ))}
                </div>

                <Link
                  href="/problems"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  All problems
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {problemsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-48 animate-pulse rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeProblems.map((p) => (
                  <Link key={p.id} href={`/problems/${p.slug}`} className="group">
                    <div className="h-full flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 transition-all duration-150 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-[0_8px_24px_-16px_rgba(0,0,0,0.16)] dark:hover:bg-[#141418]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                            {p.category}
                          </span>
                          <DifficultyTag difficulty={p.difficulty} />
                        </div>

                        <h3 className="mt-3.5 text-[15px] font-semibold text-zinc-950 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {p.title}
                        </h3>

                        <p className="mt-2 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                          {p.summary}
                        </p>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-xs">
                        <span className="font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                          +{p.xpReward} XP
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-zinc-950 dark:group-hover:text-white">
                          Open studio
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================= 04 / CURRICULUM ================= */}
        <section className="py-20 lg:py-24 border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0c0c0f]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-medium mb-2.5">
                  04 / Curriculum
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
                  Courses &amp; learning paths
                </h2>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400 max-w-lg">
                  56+ engineering lessons and 32+ interactive checkpoint quizzes
                  authored by principal architects and SRE leads.
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Browse curriculum
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {coursesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-52 animate-pulse rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#111114]"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#111114] overflow-hidden">
                {featuredCourses.map((c) => (
                  <Link
                    key={c.id}
                    href={`/courses/${c.slug}`}
                    className="group flex flex-col justify-between p-5 bg-white dark:bg-[#111114] hover:bg-zinc-50 dark:hover:bg-zinc-900/70 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {c.category}
                        </span>
                        <DifficultyTag difficulty={c.difficulty} />
                      </div>
                      <h3 className="mt-4 text-[15px] font-semibold text-zinc-950 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {c.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                        {c.subtitle}
                      </p>
                    </div>

                    <div className="mt-6 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {c.lessonCount} lessons
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {c.estimatedHours}h
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
                        <span className="truncate">{c.instructorName}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================= 05 / ENGINEER STORIES & FAQ ================= */}
        <section className="py-20 lg:py-24 border-b border-zinc-200 dark:border-zinc-800/80 bg-[#fafafa] dark:bg-[#09090b]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-14">
            {/* Stories */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-medium">
                    05 / Engineer Stories
                  </span>
                  <span className="rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                    Demo Content
                  </span>
                </div>
                <h2 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
                  How engineers practice for Senior &amp; Staff roles
                </h2>
              </div>

              <div className="space-y-3.5">
                {TESTIMONIALS.map((t) => (
                  <div
                    key={t.author}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5"
                  >
                    <p className="text-[13.5px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-2 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/80">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                          {t.initials}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-zinc-950 dark:text-white">
                            {t.author}
                          </div>
                          <div className="text-[11px] text-zinc-500">{t.role}</div>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                        {t.outcome}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQ */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-medium mb-2">
                  FAQ
                </div>
                <h2 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
                  Common questions
                </h2>
              </div>

              <FaqAccordion />
            </div>
          </div>
        </section>

        {/* ================= FINAL CTA ================= */}
        <section className="py-20 lg:py-24 bg-white dark:bg-[#09090b]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#111114] px-6 py-14 sm:px-12 sm:py-16">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="max-w-xl">
                  <div className="font-mono text-xs uppercase tracking-[0.12em] text-zinc-500 mb-3">
                    Get Started
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white leading-tight">
                    Ready to architect systems under real production pressure?
                  </h2>
                  <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Create a free account or sign in immediately with one-click
                    demo credentials to explore the HLD Studio, Incident Lab, and
                    Mock Interviews.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Link
                    href="/register"
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-zinc-950 px-5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
                  >
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-5 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    Explore Demo Accounts
                  </Link>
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
