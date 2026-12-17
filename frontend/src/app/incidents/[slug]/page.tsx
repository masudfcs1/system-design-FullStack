"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Database,
  Flame,
  Network,
  Pause,
  Play,
  RefreshCw,
  Server,
  ShieldAlert,
  Terminal,
  Wrench,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Navbar } from "@/components/layout/navbar";
import {
  Badge,
  Button,
  Card,
  DifficultyBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { MetricsSnapshot, SimulationLog } from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface ActionOption {
  id: string;
  label: string;
  desc: string;
  category: string;
}

interface IncidentDetail {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  summary: string;
  scenarioContext: string;
  availableActions: ActionOption[];
  xpReward: number;
}

interface SimulationSession {
  id: string;
  status: string;
  currentTick: number;
  elapsedSeconds: number;
  appliedActions: string[];
  currentMetrics: MetricsSnapshot;
  metricsHistory: MetricsSnapshot[];
  logs: SimulationLog[];
  incident: IncidentDetail;
}

interface EvaluationReport {
  id: string;
  rootCauseScore: number;
  solutionCorrectnessScore: number;
  recoveryTimeSeconds: number;
  availabilityPct: number;
  performanceScore: number;
  costTradeoffScore: number;
  overallScore: number;
  summary: string;
  strengths: string[];
  improvements: string[];
}

export default function IncidentLabSessionPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);

  const [session, setSession] = useState<SimulationSession | null>(null);
  const [autoTick, setAutoTick] = useState(true);
  const [starting, setStarting] = useState(false);
  const [rootCause, setRootCause] = useState("");
  const [evaluation, setEvaluation] = useState<EvaluationReport | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const { data: incident, isLoading } = useQuery({
    queryKey: ["incident-detail", slug],
    queryFn: () => apiFetch<IncidentDetail>(`/incidents/${slug}`),
    enabled: Boolean(slug),
  });

  const startSession = async () => {
    if (!user) {
      pushToast({
        title: "Sign in required",
        description: "Sign in (or use a Demo Student account) to run live incident sessions.",
        variant: "warning",
      });
      return;
    }
    setStarting(true);
    setEvaluation(null);
    try {
      const s = await apiFetch<SimulationSession>("/simulations/start", {
        method: "POST",
        body: JSON.stringify({ incidentSlug: slug }),
      });
      setSession(s);
      setAutoTick(true);
      pushToast({ title: "Incident simulation active", variant: "info" });
    } catch (err) {
      pushToast({
        title: "Failed to start simulation",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setStarting(false);
    }
  };

  const tickOnce = async () => {
    if (!session || session.status !== "ACTIVE") return;
    try {
      const updated = await apiFetch<SimulationSession>(
        `/simulations/${session.id}/tick`,
        { method: "POST" }
      );
      setSession(updated);
    } catch {
      setAutoTick(false);
    }
  };

  useEffect(() => {
    if (!session || session.status !== "ACTIVE" || !autoTick) return;
    const t = setInterval(() => {
      void tickOnce();
    }, 3500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, session?.status, autoTick]);

  const applyAction = async (actionId: string) => {
    if (!session || session.status !== "ACTIVE") return;
    setBusyAction(actionId);
    try {
      const updated = await apiFetch<SimulationSession>(
        `/simulations/${session.id}/action`,
        {
          method: "POST",
          body: JSON.stringify({ action: actionId }),
        }
      );
      setSession(updated);
      pushToast({ title: `Applied fix: ${actionId}`, variant: "success" });
    } catch (err) {
      pushToast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const completeIncident = async () => {
    if (!session) return;
    try {
      const evalRes = await apiFetch<EvaluationReport>(
        `/simulations/${session.id}/complete`,
        {
          method: "POST",
          body: JSON.stringify({ rootCause }),
        }
      );
      setEvaluation(evalRes);
      setAutoTick(false);
      setSession((s) => (s ? { ...s, status: "RESOLVED" } : s));
      pushToast({
        title: `Incident Report Ready (${evalRes.overallScore}/100)`,
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Failed to complete evaluation",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const m = session?.currentMetrics;
  const health = m?.serviceHealth || {};

  const nodeColor = (key: string) => {
    const st = health[key] || "HEALTHY";
    if (st === "CRITICAL") return "border-rose-500 bg-rose-950/40 text-rose-200 animate-pulse";
    if (st === "DEGRADED") return "border-amber-500 bg-amber-950/30 text-amber-200";
    return "border-emerald-500/50 bg-emerald-950/20 text-emerald-200";
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/incidents"
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white">
                  {incident?.title || "Incident Lab"}
                </h1>
                {incident && <DifficultyBadge difficulty={incident.difficulty} />}
                {incident && <Badge variant="info">{incident.category}</Badge>}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{incident?.summary}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!session ? (
              <Button onClick={startSession} disabled={starting || isLoading}>
                <Play className="h-4 w-4" />
                {starting ? "Injecting Fault..." : "Start Live Simulation"}
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAutoTick((v) => !v)}
                >
                  {autoTick ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoTick ? "Pause Stream" : "Resume Stream"}
                </Button>
                <Button variant="outline" size="sm" onClick={tickOnce}>
                  <RefreshCw className="h-3.5 w-3.5" /> Tick +5s
                </Button>
                <Button variant="ghost" size="sm" onClick={startSession}>
                  Restart Lab
                </Button>
              </>
            )}
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-64" />
        ) : !session ? (
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
              <ShieldAlert className="h-4 w-4" />
              Incident Briefing & On-Call Context
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {incident?.scenarioContext}
            </p>
            {!user && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-center justify-between">
                <span>Sign in (or pick a Demo account) to persist simulation telemetry and earn XP.</span>
                <Link href="/login">
                  <Button size="sm" variant="secondary">Sign In</Button>
                </Link>
              </div>
            )}
            <Button onClick={startSession} disabled={starting}>
              <Play className="h-4 w-4" />
              Launch Simulation Session
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 8 cols: Topology, Live KPIs, Charts, Logs */}
            <div className="lg:col-span-8 space-y-5">
              {/* Live KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card className="p-3.5">
                  <div className="text-[11px] text-slate-400">Traffic / Throughput</div>
                  <div className="mt-1 text-lg font-bold font-mono text-white">
                    {Math.round(m?.throughputRps || 0)} / {Math.round(m?.incomingRps || 0)}{" "}
                    <span className="text-[10px] text-slate-500">RPS</span>
                  </div>
                </Card>
                <Card className="p-3.5">
                  <div className="text-[11px] text-slate-400">p95 Latency</div>
                  <div
                    className={`mt-1 text-lg font-bold font-mono ${
                      (m?.latencyMs || 0) > 300 ? "text-rose-400" : "text-emerald-400"
                    }`}
                  >
                    {Math.round(m?.latencyMs || 0)} ms
                  </div>
                </Card>
                <Card className="p-3.5">
                  <div className="text-[11px] text-slate-400">Error Rate / Availability</div>
                  <div
                    className={`mt-1 text-lg font-bold font-mono ${
                      (m?.errorRatePct || 0) > 2 ? "text-rose-400" : "text-emerald-400"
                    }`}
                  >
                    {m?.errorRatePct?.toFixed(2)}% ({m?.availabilityPct?.toFixed(1)}%)
                  </div>
                </Card>
                <Card className="p-3.5">
                  <div className="text-[11px] text-slate-400">DB Pool / Cache Hit</div>
                  <div className="mt-1 text-lg font-bold font-mono text-sky-300">
                    {Math.round(m?.dbConnectionsPct || 0)}% / {Math.round(m?.cacheHitRatioPct || 0)}%
                  </div>
                </Card>
              </div>

              {/* Interactive Service Health Topology */}
              <Card className="p-4 bg-grid-engineering">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-indigo-400" />
                    Live System Topology (Tick #{session.currentTick} • {session.elapsedSeconds}s elapsed)
                  </span>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="text-emerald-400">● Healthy</span>
                    <span className="text-amber-400">● Degraded</span>
                    <span className="text-rose-400">● Critical</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { key: "gateway", label: "API Gateway", icon: <Network className="h-4 w-4" />, metric: `Err ${m?.errorRatePct?.toFixed(1)}%` },
                    { key: "app", label: "App Cluster", icon: <Server className="h-4 w-4" />, metric: `CPU ${Math.round(m?.cpuPct || 0)}% / Mem ${Math.round(m?.memoryPct || 0)}%` },
                    { key: "cache", label: "Redis Cache", icon: <Flame className="h-4 w-4" />, metric: `Hit ${Math.round(m?.cacheHitRatioPct || 0)}%` },
                    { key: "db", label: "PostgreSQL", icon: <Database className="h-4 w-4" />, metric: `Pool ${Math.round(m?.dbConnectionsPct || 0)}%` },
                    { key: "queue", label: "Kafka / Queue", icon: <Cpu className="h-4 w-4" />, metric: `Depth ${m?.queueDepth || 0}` },
                  ].map((node) => (
                    <div
                      key={node.key}
                      className={`rounded-xl border p-3 transition ${nodeColor(node.key)}`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        {node.icon}
                        <span className="truncate">{node.label}</span>
                      </div>
                      <div className="mt-1.5 font-mono text-[10px] opacity-90">
                        {node.metric}
                      </div>
                      <div className="mt-1 text-[9px] font-bold uppercase tracking-wider">
                        {health[node.key] || "HEALTHY"}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Telemetry Time-Series Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-slate-300 mb-3">
                    p95 Latency (ms) & Error Rate (%)
                  </h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={session.metricsHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                        <YAxis stroke="#64748b" fontSize={10} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            border: "1px solid #334155",
                            fontSize: "11px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="latencyMs"
                          stroke="#f43f5e"
                          fill="#f43f5e33"
                          name="Latency (ms)"
                        />
                        <Area
                          type="monotone"
                          dataKey="errorRatePct"
                          stroke="#f59e0b"
                          fill="#f59e0b22"
                          name="Error %"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-xs font-semibold text-slate-300 mb-3">
                    DB Connections (%) vs Cache Hit Ratio (%)
                  </h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={session.metricsHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                        <YAxis stroke="#64748b" fontSize={10} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            border: "1px solid #334155",
                            fontSize: "11px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="dbConnectionsPct"
                          stroke="#3b82f6"
                          fill="#3b82f633"
                          name="DB Pool %"
                        />
                        <Area
                          type="monotone"
                          dataKey="cacheHitRatioPct"
                          stroke="#10b981"
                          fill="#10b98122"
                          name="Cache Hit %"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>

              {/* Live Service Logs */}
              <Card className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Terminal className="h-4 w-4 text-sky-400" />
                    Production Telemetry & Service Logs
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {session.logs.length} events
                  </span>
                </div>
                <div className="max-h-52 overflow-y-auto rounded-lg border border-slate-800 bg-[#050811] p-3 font-mono text-[11px] space-y-1.5">
                  {[...session.logs].reverse().map((l, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-slate-600 shrink-0">[{l.timestamp}]</span>
                      <span
                        className={`shrink-0 font-bold ${
                          l.level === "ERROR"
                            ? "text-rose-400"
                            : l.level === "WARN"
                            ? "text-amber-400"
                            : l.level === "RECOVERY"
                            ? "text-emerald-400"
                            : "text-sky-400"
                        }`}
                      >
                        [{l.level}]
                      </span>
                      <span className="text-indigo-300 shrink-0">{l.service}:</span>
                      <span className="text-slate-300">{l.message}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right 4 cols: Context, Remediation Controls, Post-Mortem */}
            <div className="lg:col-span-4 space-y-4">
              <Card className="p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-200 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  Incident Report
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {session.incident?.scenarioContext}
                </p>
              </Card>

              <Card className="p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-200 flex items-center gap-1.5">
                  <Wrench className="h-4 w-4 text-indigo-400" />
                  Engineering Remediations
                </h3>
                <div className="space-y-2">
                  {(session.incident?.availableActions || []).map((act) => {
                    const applied = session.appliedActions?.includes(act.id);
                    return (
                      <button
                        key={act.id}
                        disabled={
                          applied ||
                          session.status !== "ACTIVE" ||
                          busyAction === act.id
                        }
                        onClick={() => applyAction(act.id)}
                        className={`w-full text-left rounded-xl border p-3 transition cursor-pointer disabled:cursor-default ${
                          applied
                            ? "border-emerald-500/40 bg-emerald-950/20"
                            : "border-slate-800 bg-slate-900/70 hover:border-indigo-500/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">
                            {act.label}
                          </span>
                          {applied ? (
                            <Badge variant="success">Applied</Badge>
                          ) : (
                            <Badge>{act.category}</Badge>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{act.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </Card>

              <Card className="p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-200">
                  Root Cause & Post-Mortem
                </h3>
                <textarea
                  rows={3}
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  disabled={Boolean(evaluation)}
                  placeholder="Summarize the root cause (e.g., Redis single-node outage caused cache stampede onto PostgreSQL)..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
                {!evaluation && (
                  <Button className="w-full" onClick={completeIncident}>
                    <CheckCircle2 className="h-4 w-4" />
                    Submit Root Cause & Grade Incident
                  </Button>
                )}

                {evaluation && (
                  <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/25 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">
                        Final Score: {evaluation.overallScore}/100
                      </span>
                      <Badge variant={evaluation.overallScore >= 70 ? "success" : "warning"}>
                        Avail: {evaluation.availabilityPct.toFixed(1)}%
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-300">{evaluation.summary}</p>
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="rounded bg-slate-900/80 p-2">Root Cause: {evaluation.rootCauseScore}</div>
                      <div className="rounded bg-slate-900/80 p-2">Solution: {evaluation.solutionCorrectnessScore}</div>
                      <div className="rounded bg-slate-900/80 p-2">Perf: {evaluation.performanceScore}</div>
                      <div className="rounded bg-slate-900/80 p-2">Cost Tradeoff: {evaluation.costTradeoffScore}</div>
                    </div>
                    {evaluation.strengths?.length > 0 && (
                      <div className="text-[11px] text-emerald-300">
                        <strong>Strengths:</strong> {evaluation.strengths.join(" ")}
                      </div>
                    )}
                    {evaluation.improvements?.length > 0 && (
                      <div className="text-[11px] text-amber-300">
                        <strong>Improvements:</strong> {evaluation.improvements.join(" ")}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
