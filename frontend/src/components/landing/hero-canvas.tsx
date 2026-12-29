"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Flame,
  Globe,
  Layers,
  Network,
  Pause,
  Play,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";

interface SimStep {
  id: string;
  shortLabel: string;
  label: string;
  badgeText: string;
  status: "healthy" | "critical" | "recovered";
  rps: string;
  p95: string;
  err: string;
  dbPool: number;
  cacheHit: number;
  slo: string;
  replicaActive: boolean;
  cacheStatus: "healthy" | "critical";
  dbStatus: "healthy" | "critical";
  gatewayStatus: "healthy" | "degraded";
  sparkline: number[];
  logs: { level: "INFO" | "WARN" | "ERROR" | "RECOVERY"; service: string; msg: string }[];
}

const SIM_STEPS: SimStep[] = [
  {
    id: "baseline",
    shortLabel: "01 Baseline",
    label: "Healthy Production Traffic",
    badgeText: "SLO 99.98% • HEALTHY",
    status: "healthy",
    rps: "4,240/s",
    p95: "28 ms",
    err: "0.02%",
    dbPool: 28,
    cacheHit: 96,
    slo: "99.98%",
    replicaActive: false,
    cacheStatus: "healthy",
    dbStatus: "healthy",
    gatewayStatus: "healthy",
    sparkline: [26, 29, 27, 30, 28, 25, 29, 27, 28, 26, 28, 28],
    logs: [
      { level: "INFO", service: "api-gateway", msg: "Rate limiter steady • 4,240 req/s routed cleanly" },
      { level: "INFO", service: "redis-cluster", msg: "Cache hit ratio 96.4% • 0 evictions/min" },
    ],
  },
  {
    id: "outage",
    shortLabel: "02 Cache Storm",
    label: "SEV-1: Cache Eviction Stampede",
    badgeText: "SEV-1 INCIDENT • DEGRADED",
    status: "critical",
    rps: "11,850/s",
    p95: "942 ms",
    err: "18.4%",
    dbPool: 98,
    cacheHit: 4,
    slo: "81.60%",
    replicaActive: false,
    cacheStatus: "critical",
    dbStatus: "critical",
    gatewayStatus: "degraded",
    sparkline: [28, 45, 110, 290, 520, 740, 890, 960, 910, 980, 935, 942],
    logs: [
      { level: "ERROR", service: "redis-cluster", msg: "Eviction storm triggered • cache hit collapsed to 4%" },
      { level: "WARN", service: "postgres-primary", msg: "Connection pool 98% saturated • 504 timeouts spiking" },
    ],
  },
  {
    id: "recovered",
    shortLabel: "03 Mitigated",
    label: "Fix Applied: Redis HA + Read Replica",
    badgeText: "RECOVERED • SLO RESTORED",
    status: "recovered",
    rps: "12,180/s",
    p95: "34 ms",
    err: "0.06%",
    dbPool: 41,
    cacheHit: 95,
    slo: "99.94%",
    replicaActive: true,
    cacheStatus: "healthy",
    dbStatus: "healthy",
    gatewayStatus: "healthy",
    sparkline: [940, 620, 310, 140, 78, 52, 41, 37, 35, 34, 35, 34],
    logs: [
      { level: "RECOVERY", service: "redis-cluster", msg: "Multi-AZ sentinel promoted • request coalescing active" },
      { level: "INFO", service: "pg-read-replica", msg: "74% read traffic offloaded • primary pool down to 41%" },
    ],
  },
];

function SparklineChart({
  data,
  status,
}: {
  data: number[];
  status: SimStep["status"];
}) {
  const max = Math.max(...data, 100);
  const min = 0;
  const width = 180;
  const height = 42;
  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / (max - min)) * (height - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const areaPoints = `0,${height} ${points} ${width},${height}`;
  const strokeColor =
    status === "critical"
      ? "#fb7185"
      : status === "recovered"
      ? "#34d399"
      : "#818cf8";
  const gradId = `spark-grad-${status}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-10 w-full overflow-visible"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.35" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function HeroArchitecturePreview() {
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const t = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % SIM_STEPS.length);
    }, 4000);
    return () => clearInterval(t);
  }, [isPlaying]);

  const step = SIM_STEPS[stepIdx];
  const isCritical = step.status === "critical";
  const isRecovered = step.status === "recovered";

  const edgeStroke = isCritical
    ? "#fb7185"
    : isRecovered
    ? "#34d399"
    : "#6366f1";

  return (
    <div className="relative">
      {/* Ambient outer glow */}
      <div
        className={`pointer-events-none absolute -inset-4 rounded-3xl blur-3xl transition-colors duration-700 ${
          isCritical
            ? "bg-rose-500/15"
            : isRecovered
            ? "bg-emerald-500/15"
            : "bg-indigo-500/15"
        }`}
      />

      <div className="relative hero-glow-border rounded-2xl border border-slate-800/90 bg-[#080d1a]/95 shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Top Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#0b1224]/90 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            </div>
            <div className="h-3.5 w-px bg-slate-800 mx-0.5" />
            <div className="flex items-center gap-1.5 rounded-md bg-slate-900/90 border border-white/[0.06] px-2.5 py-1">
              <Layers className="h-3 w-3 text-indigo-400" />
              <span className="font-mono text-[11px] text-slate-300">
                checkout-core.topology
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition-colors ${
                isCritical
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  : isRecovered
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-indigo-500/35 bg-indigo-500/15 text-indigo-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isCritical
                    ? "bg-rose-400 animate-ping"
                    : isRecovered
                    ? "bg-emerald-400"
                    : "bg-indigo-400"
                }`}
              />
              {step.badgeText}
            </span>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              title={isPlaying ? "Pause simulation" : "Resume simulation"}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-800 bg-slate-900/80 text-slate-400 hover:text-white hover:border-slate-700 transition cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
            </button>
          </div>
        </div>

        {/* Scenario Controls Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#090f1f]/70 px-4 py-2">
          <div className="flex items-center gap-1.5">
            {SIM_STEPS.map((s, i) => {
              const active = i === stepIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setStepIdx(i);
                    setIsPlaying(false);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                    active
                      ? s.status === "critical"
                        ? "bg-rose-500/20 text-rose-200 border border-rose-500/40 shadow-sm"
                        : s.status === "recovered"
                        ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 shadow-sm"
                        : "bg-indigo-500/20 text-indigo-200 border border-indigo-500/40 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent"
                  }`}
                >
                  {s.shortLabel}
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] text-slate-500">
            <Cpu className="h-3 w-3 text-indigo-400" />
            Deterministic Go Engine
          </span>
        </div>

        {/* Interactive Topology Canvas */}
        <div className="relative p-4 sm:p-5 bg-dot-matrix bg-[#060a15]/90">
          {/* Subtle inner spotlight */}
          <div
            className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
              isCritical
                ? "bg-[radial-gradient(circle_at_72%_48%,rgba(244,63,94,0.12),transparent_55%)]"
                : "bg-[radial-gradient(circle_at_50%_40%,rgba(99,102,241,0.10),transparent_60%)]"
            }`}
          />

          {/* SVG Flow Connectors (Desktop) */}
          <svg
            className="pointer-events-none absolute inset-0 hidden sm:block h-full w-full"
            viewBox="0 0 600 220"
            preserveAspectRatio="none"
          >
            {/* Clients -> API Gateway */}
            <path
              d="M 135 108 L 210 108"
              stroke={edgeStroke}
              strokeOpacity="0.45"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M 135 108 L 210 108"
              stroke={edgeStroke}
              strokeWidth="2"
              fill="none"
              className={isCritical ? "animate-dash-flow-fast" : "animate-dash-flow"}
            />

            {/* API Gateway -> Redis Cluster (Top branch) */}
            <path
              d="M 325 94 C 365 94, 372 52, 415 52"
              stroke={step.cacheStatus === "critical" ? "#fb7185" : "#34d399"}
              strokeOpacity="0.35"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M 325 94 C 365 94, 372 52, 415 52"
              stroke={step.cacheStatus === "critical" ? "#fb7185" : "#34d399"}
              strokeWidth="2"
              fill="none"
              className={isCritical ? "animate-dash-flow-fast" : "animate-dash-flow"}
            />

            {/* API Gateway -> PostgreSQL Primary (Bottom branch) */}
            <path
              d="M 325 122 C 365 122, 372 162, 415 162"
              stroke={step.dbStatus === "critical" ? "#fb7185" : "#38bdf8"}
              strokeOpacity="0.35"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M 325 122 C 365 122, 372 162, 415 162"
              stroke={step.dbStatus === "critical" ? "#fb7185" : "#38bdf8"}
              strokeWidth="2"
              fill="none"
              className={isCritical ? "animate-dash-flow-fast" : "animate-dash-flow"}
            />
          </svg>

          {/* Nodes Layout */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center min-h-[196px]">
            {/* Col 1: Edge / Clients */}
            <motion.div
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="rounded-xl border border-sky-500/30 bg-[#0c1428]/95 p-3.5 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                  <div className="rounded-lg bg-sky-500/15 p-1.5">
                    <Globe className="h-3.5 w-3.5" />
                  </div>
                  Edge & Clients
                </div>
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between font-mono">
                <span className="text-[10px] text-slate-500 uppercase">Ingress</span>
                <span className="text-xs font-semibold text-white tabular-nums">
                  {step.rps}
                </span>
              </div>
              <div className="mt-1.5 text-[10px] text-slate-400 flex items-center gap-1">
                <Zap className="h-3 w-3 text-sky-400" /> TLS 1.3 • CloudFront CDN
              </div>
            </motion.div>

            {/* Col 2: API Gateway + Service */}
            <motion.div
              animate={{ y: [0, 2, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className={`rounded-xl border p-3.5 shadow-lg transition-colors duration-500 ${
                step.gatewayStatus === "degraded"
                  ? "border-amber-500/50 bg-amber-950/20"
                  : "border-indigo-500/35 bg-[#0c1428]/95"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-300 text-xs font-semibold">
                  <div className="rounded-lg bg-indigo-500/15 p-1.5">
                    <Network className="h-3.5 w-3.5 text-indigo-400" />
                  </div>
                  API Gateway
                </div>
                <span
                  className={`h-2 w-2 rounded-full ${
                    step.gatewayStatus === "degraded"
                      ? "bg-amber-400 animate-pulse"
                      : "bg-emerald-400"
                  }`}
                />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between font-mono">
                <span className="text-[10px] text-slate-500 uppercase">p95 Latency</span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    isCritical ? "text-rose-300" : "text-white"
                  }`}
                >
                  {step.p95}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                <span>Token Bucket</span>
                <span className="font-mono text-indigo-300">
                  {isRecovered ? "Coalesced" : "3x Pods"}
                </span>
              </div>
            </motion.div>

            {/* Col 3: Data Tier (Redis + Postgres) */}
            <div className="space-y-3">
              {/* Redis Node */}
              <motion.div
                animate={{
                  scale: step.cacheStatus === "critical" ? [1, 1.02, 1] : 1,
                }}
                transition={{ duration: 1.2, repeat: Infinity }}
                className={`rounded-xl border p-3 shadow-lg transition-colors duration-500 ${
                  step.cacheStatus === "critical"
                    ? "border-rose-500/60 bg-rose-950/30"
                    : "border-emerald-500/35 bg-[#0c1428]/95"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <Flame className="h-3.5 w-3.5" />
                    Redis Cluster
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                      step.cacheStatus === "critical"
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-emerald-500/15 text-emerald-300"
                    }`}
                  >
                    {step.cacheStatus === "critical" ? "EVICTING" : "HIT " + step.cacheHit + "%"}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${step.cacheHit}%` }}
                    transition={{ duration: 0.6 }}
                    className={`h-full rounded-full ${
                      step.cacheStatus === "critical"
                        ? "bg-rose-500"
                        : "bg-emerald-400"
                    }`}
                  />
                </div>
              </motion.div>

              {/* Postgres Node */}
              <motion.div
                animate={{
                  scale: step.dbStatus === "critical" ? [1, 1.02, 1] : 1,
                }}
                transition={{ duration: 1.1, repeat: Infinity }}
                className={`rounded-xl border p-3 shadow-lg transition-colors duration-500 ${
                  step.dbStatus === "critical"
                    ? "border-rose-500/60 bg-rose-950/30"
                    : "border-blue-500/35 bg-[#0c1428]/95"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                    <Database className="h-3.5 w-3.5" />
                    PostgreSQL {step.replicaActive ? "+ Replica" : "Primary"}
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                      step.dbStatus === "critical"
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-sky-500/15 text-sky-300"
                    }`}
                  >
                    POOL {step.dbPool}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${step.dbPool}%` }}
                    transition={{ duration: 0.6 }}
                    className={`h-full rounded-full ${
                      step.dbPool > 80
                        ? "bg-rose-500"
                        : step.dbPool > 60
                        ? "bg-amber-400"
                        : "bg-sky-400"
                    }`}
                  />
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Telemetry Metrics + Sparkline Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 border-t border-white/[0.06] bg-[#0a1020] px-4 py-3.5 items-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Throughput
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-white tabular-nums">
              {step.rps}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              p95 Latency
            </div>
            <div
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                isCritical ? "text-rose-400" : "text-emerald-300"
              }`}
            >
              {step.p95}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Error Rate
            </div>
            <div
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                isCritical ? "text-rose-400" : "text-slate-200"
              }`}
            >
              {step.err}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Availability
            </div>
            <div
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                isCritical ? "text-amber-300" : "text-indigo-300"
              }`}
            >
              {step.slo}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-[9px] uppercase tracking-wider text-slate-500 mb-0.5 flex items-center justify-between">
              <span>Latency Trend</span>
              <Activity className="h-2.5 w-2.5 text-slate-500" />
            </div>
            <SparklineChart data={step.sparkline} status={step.status} />
          </div>
        </div>

        {/* Live Deterministic Event Stream */}
        <div className="border-t border-white/[0.06] bg-[#060913] px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <Terminal className="h-3.5 w-3.5 text-indigo-400" />
              <span>{step.label}</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono">
              {isCritical ? (
                <span className="inline-flex items-center gap-1 text-rose-400">
                  <AlertTriangle className="h-3 w-3" /> 2 SPOFs Detected
                </span>
              ) : isRecovered ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Verified Fix
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-indigo-300">
                  <ShieldCheck className="h-3 w-3" /> All Checks Passing
                </span>
              )}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="space-y-1 font-mono text-[11px]"
            >
              {step.logs.map((log, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 leading-relaxed text-slate-400"
                >
                  <span
                    className={`shrink-0 rounded px-1 py-0.2 text-[9px] font-bold ${
                      log.level === "ERROR"
                        ? "bg-rose-500/20 text-rose-300"
                        : log.level === "WARN"
                        ? "bg-amber-500/20 text-amber-300"
                        : log.level === "RECOVERY"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-indigo-500/15 text-indigo-300"
                    }`}
                  >
                    {log.level}
                  </span>
                  <span className="shrink-0 text-slate-500">[{log.service}]</span>
                  <span className="text-slate-300 truncate">{log.msg}</span>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
