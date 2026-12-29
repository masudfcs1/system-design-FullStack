"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Flame,
  Globe,
  Network,
  Pause,
  Play,
  ShieldCheck,
  Terminal,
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
  logs: { level: "INFO" | "WARN" | "ERROR" | "FIX"; service: string; msg: string }[];
}

const SIM_STEPS: SimStep[] = [
  {
    id: "baseline",
    shortLabel: "Baseline",
    label: "Healthy Production Traffic",
    badgeText: "SLO 99.98%",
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
      { level: "INFO", service: "api-gateway", msg: "4,240 req/s routed cleanly across 3 pods" },
      { level: "INFO", service: "redis-cluster", msg: "Hit ratio 96.4% — zero evictions/min" },
    ],
  },
  {
    id: "outage",
    shortLabel: "Cache Storm",
    label: "SEV-1: Cache Eviction Stampede",
    badgeText: "SEV-1 OUTAGE",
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
      { level: "ERROR", service: "redis-cluster", msg: "Eviction storm triggered — hit ratio dropped to 4%" },
      { level: "WARN", service: "pg-primary", msg: "Connection pool at 98% — 504 timeouts rising" },
    ],
  },
  {
    id: "recovered",
    shortLabel: "Mitigated",
    label: "Fix Applied: Redis HA + Read Replica",
    badgeText: "RECOVERED",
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
      { level: "FIX", service: "redis-cluster", msg: "Multi-AZ sentinel promoted + request coalescing enabled" },
      { level: "INFO", service: "pg-replica", msg: "74% read load offloaded — primary pool back to 41%" },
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
  const width = 140;
  const height = 34;
  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - (val / max) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const strokeColor =
    status === "critical"
      ? "#e11d48"
      : status === "recovered"
      ? "#059669"
      : "#2563eb";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-full overflow-visible"
      preserveAspectRatio="none"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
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
    }, 4200);
    return () => clearInterval(t);
  }, [isPlaying]);

  const step = SIM_STEPS[stepIdx];
  const isCritical = step.status === "critical";
  const isRecovered = step.status === "recovered";

  const edgeStroke = isCritical
    ? "#e11d48"
    : isRecovered
    ? "#10b981"
    : "#2563eb";

  return (
    <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_20px_50px_-24px_rgba(0,0,0,0.16)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)] overflow-hidden">
      {/* Top Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-800" />
          <span className="font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
            checkout-core.topology
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition-colors ${
              isCritical
                ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                : isRecovered
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
                : "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isCritical
                  ? "bg-rose-500"
                  : isRecovered
                  ? "bg-emerald-500"
                  : "bg-blue-600 dark:bg-blue-400"
              }`}
            />
            {step.badgeText}
          </span>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            title={isPlaying ? "Pause simulation" : "Resume simulation"}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Scenario Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-4 py-2 bg-white dark:bg-[#111114]">
        <div className="inline-flex items-center rounded-lg bg-zinc-100 dark:bg-zinc-900 p-0.5 border border-zinc-200/80 dark:border-zinc-800">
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
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {s.shortLabel}
              </button>
            );
          })}
        </div>
        <span className="hidden sm:inline font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
          Deterministic Go Engine · 1 tick/s
        </span>
      </div>

      {/* Blueprint Topology Canvas */}
      <div className="relative p-5 bg-zinc-50/70 dark:bg-[#0c0c0f] bg-dot-matrix">
        {/* SVG Flow Connectors */}
        <svg
          className="pointer-events-none absolute inset-0 hidden sm:block h-full w-full"
          viewBox="0 0 600 220"
          preserveAspectRatio="none"
        >
          {/* Clients -> Gateway */}
          <path
            d="M 145 110 L 210 110"
            className="stroke-zinc-300 dark:stroke-zinc-700"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M 145 110 L 210 110"
            stroke={edgeStroke}
            strokeWidth="1.75"
            fill="none"
            className={isCritical ? "animate-dash-flow-fast" : "animate-dash-flow"}
          />

          {/* Gateway -> Redis */}
          <path
            d="M 330 96 C 370 96, 376 54, 418 54"
            className="stroke-zinc-300 dark:stroke-zinc-700"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M 330 96 C 370 96, 376 54, 418 54"
            stroke={step.cacheStatus === "critical" ? "#e11d48" : "#10b981"}
            strokeWidth="1.75"
            fill="none"
            className={isCritical ? "animate-dash-flow-fast" : "animate-dash-flow"}
          />

          {/* Gateway -> Postgres */}
          <path
            d="M 330 124 C 370 124, 376 164, 418 164"
            className="stroke-zinc-300 dark:stroke-zinc-700"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M 330 124 C 370 124, 376 164, 418 164"
            stroke={step.dbStatus === "critical" ? "#e11d48" : "#2563eb"}
            strokeWidth="1.75"
            fill="none"
            className={isCritical ? "animate-dash-flow-fast" : "animate-dash-flow"}
          />
        </svg>

        {/* Architecture Nodes */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center min-h-[192px]">
          {/* Node 1: Clients */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418] p-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                <Globe className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                Edge CDN
              </div>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between font-mono">
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase">
                Ingress
              </span>
              <span className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 tabular-nums">
                {step.rps}
              </span>
            </div>
            <div className="mt-1 text-[10px] text-zinc-500">TLS 1.3 · Anycast</div>
          </div>

          {/* Node 2: Gateway */}
          <div
            className={`rounded-lg border p-3.5 shadow-xs transition-colors duration-300 ${
              step.gatewayStatus === "degraded"
                ? "border-amber-300 bg-amber-50/70 dark:border-amber-500/40 dark:bg-amber-950/20"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                <Network className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                API Gateway
              </div>
              <span
                className={`h-2 w-2 rounded-full ${
                  step.gatewayStatus === "degraded" ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between font-mono">
              <span className="text-[10px] text-zinc-400 dark:text-zinc-500 uppercase">
                p95
              </span>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  isCritical
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-zinc-950 dark:text-zinc-100"
                }`}
              >
                {step.p95}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500">
              <span>Token Bucket</span>
              <span className="font-mono text-zinc-700 dark:text-zinc-300">
                {isRecovered ? "Coalesced" : "3 pods"}
              </span>
            </div>
          </div>

          {/* Node 3 & 4: Data Tier */}
          <div className="space-y-3">
            {/* Redis */}
            <div
              className={`rounded-lg border p-3 shadow-xs transition-colors duration-300 ${
                step.cacheStatus === "critical"
                  ? "border-rose-300 bg-rose-50/80 dark:border-rose-500/45 dark:bg-rose-950/25"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418]"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  Redis
                </div>
                <span
                  className={`font-mono text-[10px] font-semibold ${
                    step.cacheStatus === "critical"
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {step.cacheStatus === "critical" ? "HIT 4%" : `HIT ${step.cacheHit}%`}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${step.cacheHit}%` }}
                  transition={{ duration: 0.5 }}
                  className={`h-full rounded-full ${
                    step.cacheStatus === "critical" ? "bg-rose-500" : "bg-emerald-500"
                  }`}
                />
              </div>
            </div>

            {/* PostgreSQL */}
            <div
              className={`rounded-lg border p-3 shadow-xs transition-colors duration-300 ${
                step.dbStatus === "critical"
                  ? "border-rose-300 bg-rose-50/80 dark:border-rose-500/45 dark:bg-rose-950/25"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141418]"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  <Database className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  {step.replicaActive ? "PG + Replica" : "PostgreSQL"}
                </div>
                <span
                  className={`font-mono text-[10px] font-semibold ${
                    step.dbStatus === "critical"
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  POOL {step.dbPool}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${step.dbPool}%` }}
                  transition={{ duration: 0.5 }}
                  className={`h-full rounded-full ${
                    step.dbPool > 80
                      ? "bg-rose-500"
                      : step.dbPool > 60
                      ? "bg-amber-500"
                      : "bg-blue-600 dark:bg-blue-500"
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hairline-Divided Telemetry Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-zinc-800 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114]">
        <div className="px-3.5 py-3">
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">RPS</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-950 dark:text-zinc-100 tabular-nums">
            {step.rps}
          </div>
        </div>
        <div className="px-3.5 py-3">
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">p95</div>
          <div
            className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
              isCritical
                ? "text-rose-600 dark:text-rose-400"
                : "text-zinc-950 dark:text-zinc-100"
            }`}
          >
            {step.p95}
          </div>
        </div>
        <div className="px-3.5 py-3">
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">Errors</div>
          <div
            className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
              isCritical
                ? "text-rose-600 dark:text-rose-400"
                : "text-zinc-950 dark:text-zinc-100"
            }`}
          >
            {step.err}
          </div>
        </div>
        <div className="px-3.5 py-3">
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">SLO</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-950 dark:text-zinc-100 tabular-nums">
            {step.slo}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1 px-3.5 py-2 flex flex-col justify-center">
          <SparklineChart data={step.sparkline} status={step.status} />
        </div>
      </div>

      {/* Deterministic Engine Event Console */}
      <div className="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0b0b0e] px-4 py-3">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
            <Terminal className="h-3.5 w-3.5 text-zinc-400" />
            <span>{step.label}</span>
          </div>
          <span className="font-mono text-[10px]">
            {isCritical ? (
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                <AlertTriangle className="h-3 w-3" /> 2 SPOFs
              </span>
            ) : isRecovered ? (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="h-3 w-3" /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="h-3 w-3" /> Healthy
              </span>
            )}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.2 }}
            className="space-y-1 font-mono text-[11px]"
          >
            {step.logs.map((log, idx) => (
              <div
                key={idx}
                className="flex items-baseline gap-2 leading-relaxed text-zinc-600 dark:text-zinc-400"
              >
                <span
                  className={`shrink-0 text-[10px] font-semibold ${
                    log.level === "ERROR"
                      ? "text-rose-600 dark:text-rose-400"
                      : log.level === "WARN"
                      ? "text-amber-600 dark:text-amber-400"
                      : log.level === "FIX"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-blue-600 dark:text-blue-400"
                  }`}
                >
                  {log.level}
                </span>
                <span className="shrink-0 text-zinc-400 dark:text-zinc-500">
                  {log.service}
                </span>
                <span className="truncate text-zinc-700 dark:text-zinc-300">
                  {log.msg}
                </span>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
