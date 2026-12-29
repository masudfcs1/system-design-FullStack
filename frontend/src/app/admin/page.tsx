"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  BookOpen,
  Bot,
  Eye,
  FileText,
  Flame,
  Layers,
  Search,
  Shield,
  ShieldCheck,
  Tag,
  Users,
  X,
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
import { Badge, Button, Card } from "@/components/ui/primitives";
import { RbacManagementTab } from "@/components/admin/RbacTab";
import {
  AdminCourseRow,
  AdminIncidentRow,
  AdminProblemRow,
  CoursesAdminTab,
  IncidentsAdminTab,
  ProblemsAdminTab,
} from "@/components/admin/ContentTabs";
import {
  AIConfigRow,
  AIManagementTab,
  AIUsageRow,
  PlatformManagementTab,
} from "@/components/admin/PlatformTabs";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useThemeStore } from "@/store/theme";
import { useToastStore } from "@/store/toast";

interface AdminOverview {
  metrics: {
    totalUsers: number;
    activeUsers: number;
    premiumUsers: number;
    totalCourses: number;
    totalProblems: number;
    totalIncidents: number;
    totalSubmissions: number;
    courseCompletionRate: number;
    revenueUsd: number;
  };
  roleBreakdown: Record<string, number>;
  growthSeries: { date: string; users: number; submissions: number }[];
  recentAuditLogs: {
    id: string;
    action: string;
    entityType: string;
    entityId?: string;
    createdAt: string;
    actor?: { email: string };
  }[];
  aiUsageLogs: AIUsageRow[];
}

interface AdminUser {
  id: string;
  email: string;
  name?: string;
  role: string;
  status: string;
  xp: number;
  plan: string;
  createdAt: string;
}

interface UserActivityDetail {
  id: string;
  email: string;
  name?: string;
  role: string;
  profile?: { xp: number; streakDays: number; experienceLevel: string };
  enrollments?: { id: string; progressPct: number; course: { title: string } }[];
  problemSubmissions?: { id: string; score: number; status: string; problem: { title: string } }[];
  incidentEvaluations?: { id: string; overallScore: number; incident: { title: string } }[];
}

interface AdminContent {
  courses: AdminCourseRow[];
  problems: AdminProblemRow[];
  incidents: AdminIncidentRow[];
  coupons: { id: string; code: string; discountPct: number; usedCount: number; maxUses: number; isActive: boolean }[];
  announcements: { id: string; title: string; message: string; severity: string; isActive: boolean }[];
  tickets: { id: string; subject: string; message: string; status: string; priority: string; adminNote?: string; user?: { email: string } }[];
  aiConfigs: AIConfigRow[];
  payments: { id: string; amountCents: number; currency: string; status: string; description: string; createdAt: string; user?: { email: string } }[];
}

type AdminTab =
  | "overview"
  | "rbac"
  | "users"
  | "courses"
  | "problems"
  | "incidents"
  | "ai"
  | "platform";

const NAV_GROUPS: {
  group: string;
  items: { id: AdminTab; label: string; icon: React.ReactNode }[];
}[] = [
  {
    group: "Operations",
    items: [
      { id: "overview", label: "Overview", icon: <Activity className="h-4 w-4" /> },
      { id: "users", label: "Users & Plans", icon: <Users className="h-4 w-4" /> },
      { id: "rbac", label: "RBAC Matrix", icon: <ShieldCheck className="h-4 w-4" /> },
    ],
  },
  {
    group: "Catalog",
    items: [
      { id: "courses", label: "Courses", icon: <BookOpen className="h-4 w-4" /> },
      { id: "problems", label: "Problems", icon: <Layers className="h-4 w-4" /> },
      { id: "incidents", label: "Incidents", icon: <Flame className="h-4 w-4" /> },
    ],
  },
  {
    group: "Infrastructure",
    items: [
      { id: "ai", label: "AI Models & Limits", icon: <Bot className="h-4 w-4" /> },
      { id: "platform", label: "Billing & Tickets", icon: <Tag className="h-4 w-4" /> },
    ],
  },
];

export default function AdminConsolePage() {
  const user = useAuthStore((s) => s.user);
  const theme = useThemeStore((s) => s.theme);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [inspectingUser, setInspectingUser] = useState<UserActivityDetail | null>(null);

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const isDark = theme === "dark";

  const { data: overview } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => apiFetch<AdminOverview>("/admin/overview"),
    enabled: Boolean(isAdmin),
  });

  const { data: users = [] } = useQuery({
    queryKey: ["admin-users", userSearch, roleFilter, statusFilter],
    queryFn: () =>
      apiFetch<AdminUser[]>(
        `/admin/users?q=${encodeURIComponent(userSearch)}&role=${roleFilter}&status=${statusFilter}`
      ),
    enabled: Boolean(isAdmin),
  });

  const { data: content } = useQuery({
    queryKey: ["admin-content"],
    queryFn: () => apiFetch<AdminContent>("/admin/content"),
    enabled: Boolean(isAdmin),
  });

  const updateUser = async (id: string, patch: { role?: string; status?: string }) => {
    try {
      await apiFetch(`/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      pushToast({ title: "User updated", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-rbac"] });
    } catch (err) {
      pushToast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Forbidden",
        variant: "error",
      });
    }
  };

  const updateSubscription = async (id: string, plan: string) => {
    try {
      await apiFetch(`/admin/users/${id}/subscription`, {
        method: "POST",
        body: JSON.stringify({ plan, billingCycle: "MONTHLY" }),
      });
      pushToast({ title: `Subscription set to ${plan}`, variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    } catch {
      pushToast({ title: "Failed to update subscription", variant: "error" });
    }
  };

  const inspectUser = async (id: string) => {
    try {
      const detail = await apiFetch<UserActivityDetail>(`/admin/users/${id}/activity`);
      setInspectingUser(detail);
    } catch {
      pushToast({ title: "Could not load user activity", variant: "error" });
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 max-w-md text-center space-y-4">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Shield className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-semibold text-zinc-950 dark:text-white">
              Admin Access Required
            </h1>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Sign in with the Demo Admin or Demo Super Admin account to manage
              RBAC roles, users, courses, problems, incidents, AI configs, and
              audit logs.
            </p>
            <Link href="/login" className="block">
              <Button className="w-full">Go to Sign In</Button>
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50">
      <Navbar />

      <div className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 lg:py-8">
        {/* Top Console Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-semibold">
                Platform Administration
              </span>
              <Badge variant="danger">{user?.role}</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
              Admin Console
            </h1>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            RBAC &amp; Audit Logging Active
          </div>
        </div>

        {/* Mobile Horizontal Tabs */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto py-4 border-b border-zinc-200 dark:border-zinc-800">
          {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                tab === item.id
                  ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        {/* Main 2-Pane Admin Shell */}
        <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-22 space-y-6">
            {NAV_GROUPS.map((group) => (
              <div key={group.group} className="space-y-1">
                <div className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-zinc-500">
                  {group.group}
                </div>
                {group.items.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                          : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-zinc-100"
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>

          {/* Main Active Tab Content */}
          <div className="lg:col-span-9 xl:col-span-10 min-w-0 space-y-6">
            {tab === "overview" && overview && (
              <div className="space-y-6">
                {/* Crisp Hairline-Divided KPI Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
                  {[
                    {
                      label: "Users (Total / Active / Pro)",
                      val: `${overview.metrics.totalUsers} / ${overview.metrics.activeUsers} / ${overview.metrics.premiumUsers}`,
                    },
                    {
                      label: "Catalog (Courses / Problems / Labs)",
                      val: `${overview.metrics.totalCourses} / ${overview.metrics.totalProblems} / ${overview.metrics.totalIncidents}`,
                    },
                    {
                      label: "Submissions & Completion",
                      val: `${overview.metrics.totalSubmissions} (${overview.metrics.courseCompletionRate.toFixed(1)}%)`,
                    },
                    {
                      label: "Platform Revenue",
                      val: `$${overview.metrics.revenueUsd.toFixed(2)}`,
                    },
                  ].map((m) => (
                    <div key={m.label} className="p-5">
                      <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        {m.label}
                      </div>
                      <div className="mt-1.5 text-xl font-semibold font-mono tracking-tight text-zinc-950 dark:text-white tabular-nums">
                        {m.val}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                  <Card className="xl:col-span-7 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                          7-Day Platform Activity
                        </h2>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          Daily signups and architecture submissions
                        </p>
                      </div>
                    </div>
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overview.growthSeries}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={isDark ? "#27272a" : "#e4e4e7"}
                          />
                          <XAxis
                            dataKey="date"
                            stroke={isDark ? "#71717a" : "#71717a"}
                            fontSize={11}
                          />
                          <YAxis
                            stroke={isDark ? "#71717a" : "#71717a"}
                            fontSize={11}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: isDark ? "#111114" : "#ffffff",
                              border: `1px solid ${isDark ? "#27272a" : "#e4e4e7"}`,
                              borderRadius: "8px",
                              color: isDark ? "#fafafa" : "#09090b",
                              fontSize: "12px",
                            }}
                          />
                          <Bar
                            dataKey="submissions"
                            fill="#2563eb"
                            radius={[4, 4, 0, 0]}
                            name="Submissions"
                          />
                          <Bar
                            dataKey="users"
                            fill="#10b981"
                            radius={[4, 4, 0, 0]}
                            name="New Users"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="xl:col-span-5 p-5 flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                        <FileText className="h-4 w-4 text-zinc-500" />
                        Audit Trail
                      </h2>
                      <span className="font-mono text-[10px] text-zinc-400">
                        Latest events
                      </span>
                    </div>
                    <div className="flex-1 max-h-60 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                      {overview.recentAuditLogs.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between py-2.5 gap-2"
                        >
                          <div className="truncate">
                            <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                              {a.action}
                            </span>{" "}
                            <span className="text-zinc-600 dark:text-zinc-400">
                              on {a.entityType}
                            </span>{" "}
                            <span className="text-zinc-400 dark:text-zinc-500">
                              · {a.actor?.email || "system"}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-zinc-400 shrink-0 tabular-nums">
                            {new Date(a.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {tab === "rbac" && <RbacManagementTab />}

            {tab === "users" && (
              <div className="space-y-4">
                <Card className="p-3 flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search users by email or name..."
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-9 pr-3 py-2 text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    {["ALL", "USER", "PREMIUM_USER", "INSTRUCTOR", "ADMIN", "SUPER_ADMIN"].map((r) => (
                      <option key={r} value={r}>
                        {r === "ALL" ? "All Roles" : r}
                      </option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    {["ALL", "ACTIVE", "SUSPENDED", "PENDING_VERIFICATION"].map((st) => (
                      <option key={st} value={st}>
                        {st === "ALL" ? "All Statuses" : st}
                      </option>
                    ))}
                  </select>
                </Card>

                <Card className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-zinc-500 dark:text-zinc-400 font-mono uppercase text-[10px]">
                      <tr>
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Assigned Role</th>
                        <th className="py-3 px-4">Subscription</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">XP</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                      {users.map((u) => (
                        <tr
                          key={u.id}
                          className="hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="font-semibold text-zinc-950 dark:text-white">
                              {u.name || "—"}
                            </div>
                            <div className="text-[11px] text-zinc-500">{u.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={u.role}
                              onChange={(e) => updateUser(u.id, { role: e.target.value })}
                              className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-xs text-zinc-900 dark:text-zinc-100"
                            >
                              {["USER", "PREMIUM_USER", "INSTRUCTOR", "ADMIN", "SUPER_ADMIN"].map(
                                (r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                )
                              )}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={u.plan || "FREE"}
                              onChange={(e) => updateSubscription(u.id, e.target.value)}
                              className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-xs text-blue-600 dark:text-blue-400 font-mono font-medium"
                            >
                              <option value="FREE">FREE</option>
                              <option value="PRO">PRO ($29)</option>
                              <option value="TEAM">TEAM ($79)</option>
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={u.status === "ACTIVE" ? "success" : "danger"}>
                              {u.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                            {u.xp}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => inspectUser(u.id)}
                            >
                              <Eye className="h-3.5 w-3.5" /> Inspect
                            </Button>
                            <Button
                              size="sm"
                              variant={u.status === "ACTIVE" ? "danger" : "secondary"}
                              onClick={() =>
                                updateUser(u.id, {
                                  status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                                })
                              }
                            >
                              {u.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              </div>
            )}

            {tab === "courses" && content && <CoursesAdminTab courses={content.courses} />}
            {tab === "problems" && content && <ProblemsAdminTab problems={content.problems} />}
            {tab === "incidents" && content && <IncidentsAdminTab incidents={content.incidents} />}
            {tab === "ai" && content && (
              <AIManagementTab
                configs={content.aiConfigs}
                usageLogs={overview?.aiUsageLogs || []}
              />
            )}
            {tab === "platform" && content && (
              <PlatformManagementTab
                coupons={content.coupons}
                announcements={content.announcements}
                tickets={content.tickets}
                payments={content.payments}
              />
            )}
          </div>
        </div>

        {/* User Activity Inspector Modal */}
        {inspectingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <Card className="w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                    {inspectingUser.name || inspectingUser.email}
                  </h3>
                  <p className="font-mono text-[11px] text-zinc-500 mt-0.5">
                    Role: {inspectingUser.role} · XP: {inspectingUser.profile?.xp || 0} · Streak:{" "}
                    {inspectingUser.profile?.streakDays || 0}d
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectingUser(null)}
                  className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3.5 space-y-2">
                  <div className="font-semibold text-zinc-950 dark:text-white">
                    Enrollments
                  </div>
                  {(inspectingUser.enrollments || []).length === 0 ? (
                    <p className="text-zinc-500">No enrollments yet.</p>
                  ) : (
                    (inspectingUser.enrollments || []).map((e) => (
                      <div
                        key={e.id}
                        className="flex justify-between text-zinc-700 dark:text-zinc-300"
                      >
                        <span className="truncate pr-2">{e.course?.title}</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400">
                          {Math.round(e.progressPct)}%
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3.5 space-y-2">
                  <div className="font-semibold text-zinc-950 dark:text-white">
                    Recent Submissions
                  </div>
                  {(inspectingUser.problemSubmissions || []).length === 0 ? (
                    <p className="text-zinc-500">No submissions yet.</p>
                  ) : (
                    (inspectingUser.problemSubmissions || []).map((s) => (
                      <div
                        key={s.id}
                        className="flex justify-between text-zinc-700 dark:text-zinc-300"
                      >
                        <span className="truncate pr-2">{s.problem?.title}</span>
                        <span className="font-mono text-blue-600 dark:text-blue-400">
                          {s.score}/100
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
