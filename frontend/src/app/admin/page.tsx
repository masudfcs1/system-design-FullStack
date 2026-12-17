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

export default function AdminConsolePage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<
    | "overview"
    | "rbac"
    | "users"
    | "courses"
    | "problems"
    | "incidents"
    | "ai"
    | "platform"
  >("overview");
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [inspectingUser, setInspectingUser] = useState<UserActivityDetail | null>(null);

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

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
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 max-w-md text-center space-y-4">
            <Shield className="h-10 w-10 text-rose-400 mx-auto" />
            <h1 className="text-xl font-bold text-white">Admin Access Required</h1>
            <p className="text-xs text-slate-400">
              Sign in with the Demo Admin or Demo Super Admin account to manage RBAC roles, users, courses, problems, incidents, AI configs, and audit logs.
            </p>
            <Link href="/login">
              <Button className="w-full">Go to Login</Button>
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="danger" className="mb-1.5">
              <Shield className="h-3 w-3" /> {user?.role} CONSOLE
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Platform Administration & RBAC
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "overview", label: "Overview", icon: <Activity className="h-3.5 w-3.5" /> },
              { id: "rbac", label: "Role Management (RBAC)", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
              { id: "users", label: "Users & Plans", icon: <Users className="h-3.5 w-3.5" /> },
              { id: "courses", label: "Courses", icon: <BookOpen className="h-3.5 w-3.5" /> },
              { id: "problems", label: "Problems", icon: <Layers className="h-3.5 w-3.5" /> },
              { id: "incidents", label: "Incidents", icon: <Flame className="h-3.5 w-3.5" /> },
              { id: "ai", label: "AI Config", icon: <Bot className="h-3.5 w-3.5" /> },
              { id: "platform", label: "Billing & Tickets", icon: <Tag className="h-3.5 w-3.5" /> },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === t.id
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === "overview" && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total / Active / Premium Users", val: `${overview.metrics.totalUsers} / ${overview.metrics.activeUsers} / ${overview.metrics.premiumUsers}` },
                { label: "Courses / Problems / Incidents", val: `${overview.metrics.totalCourses} / ${overview.metrics.totalProblems} / ${overview.metrics.totalIncidents}` },
                { label: "Submissions / Completion Rate", val: `${overview.metrics.totalSubmissions} (${overview.metrics.courseCompletionRate.toFixed(1)}%)` },
                { label: "Platform Revenue", val: `$${overview.metrics.revenueUsd.toFixed(2)}` },
              ].map((m) => (
                <Card key={m.label} className="p-4">
                  <div className="text-xs text-slate-400">{m.label}</div>
                  <div className="mt-1.5 text-xl font-bold font-mono text-white">{m.val}</div>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-7 p-5">
                <h2 className="text-sm font-bold text-white mb-4">
                  7-Day Platform Growth (Signups & Submissions)
                </h2>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.growthSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          border: "1px solid #334155",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="submissions" fill="#6366f1" radius={[4, 4, 0, 0]} name="Submissions" />
                      <Bar dataKey="users" fill="#10b981" radius={[4, 4, 0, 0]} name="New Users" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="lg:col-span-5 p-5 space-y-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-400" /> Audit Trail
                </h2>
                <div className="max-h-56 overflow-y-auto space-y-2 text-xs">
                  {overview.recentAuditLogs.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2"
                    >
                      <div className="truncate pr-2">
                        <span className="font-mono text-indigo-300">{a.action}</span>{" "}
                        <span className="text-slate-400">on {a.entityType}</span>{" "}
                        <span className="text-slate-500">by {a.actor?.email || "system"}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0">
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
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users by email or name..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200"
              >
                {["ALL", "USER", "PREMIUM_USER", "INSTRUCTOR", "ADMIN", "SUPER_ADMIN"].map((r) => (
                  <option key={r} value={r}>{r === "ALL" ? "All Roles" : r}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200"
              >
                {["ALL", "ACTIVE", "SUSPENDED", "PENDING_VERIFICATION"].map((st) => (
                  <option key={st} value={st}>{st === "ALL" ? "All Statuses" : st}</option>
                ))}
              </select>
            </Card>

            <Card className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Assigned Role</th>
                    <th className="py-3 px-4">Subscription</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">XP</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{u.name || "—"}</div>
                        <div className="text-[11px] text-slate-400">{u.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          onChange={(e) => updateUser(u.id, { role: e.target.value })}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                        >
                          {["USER", "PREMIUM_USER", "INSTRUCTOR", "ADMIN", "SUPER_ADMIN"].map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.plan || "FREE"}
                          onChange={(e) => updateSubscription(u.id, e.target.value)}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-indigo-300 font-mono"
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
                      <td className="py-3 px-4 font-mono">{u.xp}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <Button size="sm" variant="ghost" onClick={() => inspectUser(u.id)}>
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

        {/* User Activity Inspector Modal */}
        {inspectingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <Card className="w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {inspectingUser.name || inspectingUser.email}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Role: {inspectingUser.role} • XP: {inspectingUser.profile?.xp || 0} • Streak: {inspectingUser.profile?.streakDays || 0}d
                  </p>
                </div>
                <button onClick={() => setInspectingUser(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-1.5">
                  <div className="font-bold text-white">Enrollments</div>
                  {(inspectingUser.enrollments || []).map((e) => (
                    <div key={e.id} className="flex justify-between text-slate-300">
                      <span>{e.course?.title}</span>
                      <span className="font-mono text-emerald-400">{Math.round(e.progressPct)}%</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-1.5">
                  <div className="font-bold text-white">Recent Submissions</div>
                  {(inspectingUser.problemSubmissions || []).map((s) => (
                    <div key={s.id} className="flex justify-between text-slate-300">
                      <span>{s.problem?.title}</span>
                      <span className="font-mono text-indigo-300">{s.score}/100</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
