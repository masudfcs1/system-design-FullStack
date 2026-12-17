"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  ChevronRight,
  Cpu,
  Flame,
  Layers,
  Mic,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trophy,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroArchitecturePreview } from "@/components/landing/hero-canvas";
import { Badge, Button, Card, DifficultyBadge } from "@/components/ui/primitives";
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

export default function LandingPage() {
  const { data: stats } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: () => apiFetch<PlatformStats>("/platform/stats"),
  });

  const { data: problems } = useQuery({
    queryKey: ["landing-problems"],
    queryFn: () => apiFetch<ProblemSummary[]>("/problems?kind=HLD"),
  });

  const { data: courses } = useQuery({
    queryKey: ["landing-courses"],
    queryFn: () => apiFetch<CourseSummary[]>("/courses"),
  });

  const featuredProblems = (problems || []).slice(0, 6);
  const featuredCourses = (courses || []).slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-800/80 pt-16 pb-20">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.16),transparent_60%)]" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <Badge variant="purple" className="px-3 py-1 text-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  HLD Studio • LLD UML • Incident Simulation Lab
                </Badge>

                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                  Design Systems.{" "}
                  <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
                    Understand Failures.
                  </span>{" "}
                  Engineer at Scale.
                </h1>

                <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-xl">
                  A full-stack engineering academy where developers architect
                  distributed systems on an interactive canvas, debug live
                  simulated production outages, and master staff-level interviews.
                </p>

                <div className="flex flex-wrap gap-3">
                  <Link href="/studio">
                    <Button size="lg">
                      Launch HLD Studio
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/incidents">
                    <Button variant="secondary" size="lg">
                      <ShieldAlert className="h-4 w-4 text-rose-400" />
                      Try Incident Lab
                    </Button>
                  </Link>
                  <Link href="/problems">
                    <Button variant="outline" size="lg">
                      Explore Top 100 Challenges
                    </Button>
                  </Link>
                </div>

                {/* Live Platform Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80">
                  <div>
                    <div className="text-2xl font-bold text-white font-mono">
                      {stats?.hldProblems ?? 15}
                    </div>
                    <div className="text-xs text-slate-400">HLD Challenges</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white font-mono">
                      {stats?.lldProblems ?? 12}
                    </div>
                    <div className="text-xs text-slate-400">LLD UML Labs</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white font-mono">
                      {stats?.incidentScenarios ?? 15}
                    </div>
                    <div className="text-xs text-slate-400">Live Incidents</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-white font-mono">
                      {stats?.courses ?? 8}
                    </div>
                    <div className="text-xs text-slate-400">Deep Courses</div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroArchitecturePreview />
              </div>
            </div>
          </div>
        </section>

        {/* Core Workflow Loop */}
        <section className="py-16 border-b border-slate-800/80 bg-[#080d1a]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Complete System Engineering Lifecycle
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                LEARN → PRACTICE → DESIGN → SIMULATE → DEBUG → GET EVALUATED → IMPROVE
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: <Layers className="h-5 w-5 text-indigo-400" />,
                  title: "Interactive HLD Studio",
                  desc: "Drag-and-drop 30+ cloud components, configure Redis/DB properties, detect SPOFs deterministically, and export PNG/SVG/PDF/JSON.",
                  href: "/studio",
                },
                {
                  icon: <Activity className="h-5 w-5 text-rose-400" />,
                  title: "Incident Simulation Lab",
                  desc: "Diagnose live traffic spikes, DB connection exhaustion, Kafka lag, and cascading outages. Apply real fixes and view recovery telemetry.",
                  href: "/incidents",
                },
                {
                  icon: <Boxes className="h-5 w-5 text-cyan-400" />,
                  title: "LLD & UML Studio",
                  desc: "Model classes, interfaces, inheritance, and composition with SOLID validation plus TypeScript, Go, Java, and Python references.",
                  href: "/lld",
                },
                {
                  icon: <Mic className="h-5 w-5 text-emerald-400" />,
                  title: "AI Mock Interviews",
                  desc: "Timed FAANG-style interviews covering clarification, capacity sizing, diagramming, follow-ups, and 9-axis scorecards.",
                  href: "/interview",
                },
              ].map((item) => (
                <Link key={item.title} href={item.href}>
                  <Card className="h-full p-5 hover:border-indigo-500/40 transition-colors group">
                    <div className="mb-3 inline-flex rounded-lg bg-slate-800/80 p-2.5">
                      {item.icon}
                    </div>
                    <h3 className="text-base font-semibold text-white group-hover:text-indigo-300 flex items-center justify-between">
                      {item.title}
                      <ChevronRight className="h-4 w-4 opacity-50 group-hover:translate-x-0.5 transition" />
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {item.desc}
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Challenges */}
        <section className="py-16 border-b border-slate-800/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Featured System Design Challenges
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  LeetCode-style workspace with progressive hints, architecture validation, and official editorials.
                </p>
              </div>
              <Link href="/problems">
                <Button variant="outline" size="sm">
                  View All Problems
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredProblems.map((p) => (
                <Link key={p.id} href={`/problems/${p.slug}`}>
                  <Card className="p-5 h-full hover:border-indigo-500/40 transition">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="info">{p.category}</Badge>
                      <DifficultyBadge difficulty={p.difficulty} />
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-white">
                      {p.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">
                      {p.summary}
                    </p>
                    <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono text-indigo-400">+{p.xpReward} XP</span>
                      <span className="text-slate-300">Solve in Studio →</span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Courses & Learning Paths */}
        <section className="py-16 border-b border-slate-800/80 bg-[#080d1a]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Structured Courses & Learning Paths
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  56+ lessons and 32+ interactive checkpoint quizzes taught by principal architects.
                </p>
              </div>
              <Link href="/courses">
                <Button variant="outline" size="sm">
                  Browse Curriculum
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredCourses.map((c) => (
                <Link key={c.id} href={`/courses/${c.slug}`}>
                  <Card className="p-5 h-full flex flex-col justify-between hover:border-indigo-500/40 transition">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="purple">{c.category}</Badge>
                        <DifficultyBadge difficulty={c.difficulty} />
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-white">
                        {c.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">
                        {c.subtitle}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{c.lessonCount} lessons</span>
                      <span>{c.estimatedHours}h • {c.instructorName}</span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials (Demo Content) & FAQ */}
        <section className="py-16 border-b border-slate-800/80">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-2xl font-bold text-white">Engineer Stories</h2>
                <Badge>Demo Testimonials</Badge>
              </div>
              <div className="space-y-4">
                {[
                  {
                    quote: "Practicing the Cache Failure and Kafka Lag labs made trade-off discussions in my Staff interview effortless.",
                    author: "Marcus Lin — Demo Senior SWE",
                  },
                  {
                    quote: "Having deterministic SPOF warnings right on the canvas caught blind spots I didn't realize I had in multi-region designs.",
                    author: "Priya Nair — Demo Platform Architect",
                  },
                ].map((t) => (
                  <Card key={t.author} className="p-5">
                    <p className="text-sm text-slate-300 italic">&ldquo;{t.quote}&rdquo;</p>
                    <p className="mt-2 text-xs font-semibold text-indigo-400">{t.author}</p>
                  </Card>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-white mb-4">FAQ</h2>
              <div className="space-y-3">
                {[
                  {
                    q: "How does architecture validation work?",
                    a: "Every diagram is checked by a deterministic Go rules engine for SPOFs, missing caching, missing load balancing, direct client-to-DB edges, and missing observability—and optionally augmented with OpenAI/Gemini when configured.",
                  },
                  {
                    q: "Are the Incident Lab simulations real-time?",
                    a: "Yes. A deterministic simulation engine recalculates throughput, p95 latency, error rate, DB connection saturation, cache hit ratio, and logs every time you tick or apply a remediation.",
                  },
                  {
                    q: "Can I try everything immediately with demo accounts?",
                    a: "Yes! Visit the Log In page to sign in as a Student, Instructor, Admin, or Super Admin in one click.",
                  },
                ].map((f) => (
                  <Card key={f.q} className="p-4">
                    <h4 className="text-sm font-semibold text-white">{f.q}</h4>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">{f.a}</p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 bg-gradient-to-b from-[#080d1a] to-[#060911]">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <h2 className="text-3xl font-bold text-white">
              Ready to architect systems under real production pressure?
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              Start with a free account or jump straight into the HLD Studio and Incident Simulation Lab.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/register">
                <Button size="lg">Create Free Account</Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="lg">Explore Demo Accounts</Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
