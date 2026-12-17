"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  Badge,
  Button,
  Card,
  DifficultyBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

interface DashboardData {
  stats: {
    problemsSolved: number;
    designsCompleted: number;
    coursesEnrolled: number;
    coursesCompleted: number;
    incidentsResolved: number;
    currentStreak: number;
    totalLearningHours: number;
    averageDesignScore: number;
    xp: number;
    skillLevel: string;
    dailyGoalMinutes: number;
    weeklyGoalProblems: number;
  };
  weeklyActivity: { day: string; submissions: number; incidents: number; xp: number }[];
  recentActivity: { type: string; title: string; detail: string; score: number; createdAt: string }[];
  enrollments: { id: string; progressPct: number; course: { slug: string; title: string; category: string } }[];
  architectures: { id: string; title: string; kind: string; updatedAt: string }[];
  recommendedProblems: { id: string; slug: string; title: string; difficulty: string; category: string; xpReward: number }[];
  achievements: { id: string; achievement: { title: string; description: string; xpReward: number } }[];
  announcements: { id: string; title: string; message: string; severity: string }[];
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const [demoLoading, setDemoLoading] = React.useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["learner-dashboard", user?.id],
    queryFn: () => apiFetch<DashboardData>("/dashboard"),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 max-w-md text-center space-y-4">
            <Badge variant="purple">Demo Preview Available</Badge>
            <h1 className="text-xl font-bold text-white">Engineering Dashboard</h1>
            <p className="text-sm text-slate-400">
              Preview the live learner dashboard instantly using the pre-seeded Demo Student account (`student@systemforge.dev`), or sign in with your own credentials.
            </p>
            <Button
              className="w-full"
              disabled={demoLoading}
              onClick={async () => {
                setDemoLoading(true);
                try {
                  await login("student@systemforge.dev", "Password123!", true);
                } finally {
                  setDemoLoading(false);
                }
              }}
            >
              {demoLoading ? "Entering Demo Dashboard..." : "Enter Demo User Dashboard (1-Click)"}
            </Button>
            <Link href="/login" className="block">
              <Button variant="secondary" className="w-full">
                Sign In / Switch Role (Admin, Instructor)
              </Button>
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                Welcome back, {user.name || user.email}
              </h1>
              <Badge variant="purple">{data?.stats.skillLevel || "ENGINEER"}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Your real-time engineering progress, streaks, and recommended practice.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/studio">
              <Button size="sm">
                <Layers className="h-4 w-4" /> Open Studio
              </Button>
            </Link>
            <Link href="/incidents">
              <Button size="sm" variant="danger">
                <ShieldAlert className="h-4 w-4" /> Incident Lab
              </Button>
            </Link>
          </div>
        </div>

        {/* Announcements */}
        {data?.announcements?.map((a) => (
          <div
            key={a.id}
            className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 flex items-center justify-between gap-4 text-xs"
          >
            <div>
              <span className="font-bold text-indigo-300">{a.title}: </span>
              <span className="text-slate-200">{a.message}</span>
            </div>
            <Badge variant="purple">Announcement</Badge>
          </div>
        ))}

        {isLoading || !data ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : (
          <>
            {/* 8 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Problems Solved", val: data.stats.problemsSolved, icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" /> },
                { label: "Designs Completed", val: data.stats.designsCompleted, icon: <Layers className="h-4 w-4 text-indigo-400" /> },
                { label: "Courses Enrolled / Done", val: `${data.stats.coursesEnrolled} / ${data.stats.coursesCompleted}`, icon: <BookOpen className="h-4 w-4 text-sky-400" /> },
                { label: "Incidents Resolved", val: data.stats.incidentsResolved, icon: <ShieldAlert className="h-4 w-4 text-rose-400" /> },
                { label: "Learning Streak", val: `${data.stats.currentStreak} days`, icon: <Flame className="h-4 w-4 text-amber-400" /> },
                { label: "Total Learning Hours", val: `${data.stats.totalLearningHours}h`, icon: <Activity className="h-4 w-4 text-cyan-400" /> },
                { label: "Avg Design Score", val: `${data.stats.averageDesignScore}/100`, icon: <Target className="h-4 w-4 text-purple-400" /> },
                { label: "Total XP", val: data.stats.xp.toLocaleString(), icon: <Zap className="h-4 w-4 text-yellow-400" /> },
              ].map((kpi) => (
                <Card key={kpi.label} className="p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{kpi.label}</span>
                    {kpi.icon}
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono text-white">
                    {kpi.val}
                  </div>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Weekly Activity Chart */}
              <Card className="lg:col-span-7 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-white">7-Day Engineering Activity (XP)</h2>
                  <span className="text-xs text-slate-400">
                    Goals: {data.stats.dailyGoalMinutes}m/day • {data.stats.weeklyGoalProblems} problems/wk
                  </span>
                </div>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.weeklyActivity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          border: "1px solid #334155",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="xp" fill="#6366f1" radius={[6, 6, 0, 0]} name="XP Earned" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Continue Learning */}
              <Card className="lg:col-span-5 p-5 space-y-4">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Play className="h-4 w-4 text-emerald-400" />
                  Continue Learning
                </h2>
                {data.enrollments.length === 0 ? (
                  <div className="text-xs text-slate-400 space-y-3">
                    <p>You haven&apos;t enrolled in a course yet.</p>
                    <Link href="/courses">
                      <Button size="sm" variant="secondary">Browse Courses</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.enrollments.map((en) => (
                      <Link
                        key={en.id}
                        href={`/courses/${en.course.slug}`}
                        className="block rounded-xl border border-slate-800 bg-slate-900/70 p-3 hover:border-indigo-500/40"
                      >
                        <div className="flex justify-between text-xs font-semibold text-white">
                          <span>{en.course.title}</span>
                          <span className="font-mono text-emerald-400">
                            {Math.round(en.progressPct)}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-indigo-500"
                            style={{ width: `${en.progressPct}%` }}
                          />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="border-t border-slate-800 pt-3">
                  <h3 className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-amber-400" />
                    Earned Achievements ({data.achievements.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {data.achievements.map((ua) => (
                      <Badge key={ua.id} variant="warning">
                        {ua.achievement.title}
                      </Badge>
                    ))}
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recommended Challenges */}
              <Card className="lg:col-span-6 p-5 space-y-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-400" />
                  Recommended Next Challenges
                </h2>
                <div className="space-y-2">
                  {data.recommendedProblems.map((p) => (
                    <Link
                      key={p.id}
                      href={`/problems/${p.slug}`}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 hover:border-indigo-500/40"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{p.title}</div>
                        <div className="text-[11px] text-slate-400">{p.category}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-indigo-400">+{p.xpReward} XP</span>
                        <DifficultyBadge difficulty={p.difficulty} />
                      </div>
                    </Link>
                  ))}
                </div>
              </Card>

              {/* Recent Activity */}
              <Card className="lg:col-span-6 p-5 space-y-3">
                <h2 className="text-sm font-bold text-white">Recent Engineering Activity</h2>
                {data.recentActivity.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Submit a problem or resolve an incident lab to build your activity log.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {data.recentActivity.map((act, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-white">{act.title}</div>
                          <div className="text-[10px] text-slate-400">
                            {act.type} • {act.detail}
                          </div>
                        </div>
                        <Badge variant="success">Score {act.score}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
