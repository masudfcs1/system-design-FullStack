"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Cpu,
  Database,
  Flame,
  MonitorSmartphone,
  Network,
  ShieldCheck,
} from "lucide-react";

const SIM_STEPS = [
  {
    label: "Healthy Baseline",
    rps: "4,200 req/s",
    p95: "32 ms",
    err: "0.02%",
    dbStatus: "healthy",
    cacheStatus: "healthy",
    note: "Redis hit ratio 96% — DB pool at 28%",
  },
  {
    label: "Fault: Cache Eviction Storm",
    rps: "11,800 req/s",
    p95: "940 ms",
    err: "18.4%",
    dbStatus: "critical",
    cacheStatus: "critical",
    note: "PostgreSQL pool saturated (98%) — 504 timeouts rising",
  },
  {
    label: "Fix Applied: Redis HA + Read Replica",
    rps: "12,100 req/s",
    p95: "38 ms",
    err: "0.08%",
    dbStatus: "healthy",
    cacheStatus: "healthy",
    note: "Auto-recovered: reads offloaded, SLO restored",
  },
];

export function HeroArchitecturePreview() {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % SIM_STEPS.length);
    }, 3200);
    return () => clearInterval(t);
  }, []);

  const step = SIM_STEPS[stepIdx];

  return (
    <div className="relative rounded-2xl border border-slate-800 bg-[#0b1120]/95 p-5 shadow-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-2 font-mono text-xs text-slate-400">
            live-studio-preview.topology
          </span>
        </div>
        <div className="flex items-center gap-2">
          {SIM_STEPS.map((s, i) => (
            <button
              key={s.label}
              onClick={() => setStepIdx(i)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                i === stepIdx
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {i === 0 ? "Normal" : i === 1 ? "Outage" : "Recovered"}
            </button>
          ))}
        </div>
      </div>

      {/* Topology Diagram */}
      <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 items-center bg-grid-engineering rounded-xl border border-slate-800/70 p-4">
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="rounded-xl border border-sky-500/30 bg-slate-900/90 p-3"
        >
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
            <MonitorSmartphone className="h-4 w-4" />
            Clients
          </div>
          <p className="mt-1 font-mono text-xs text-slate-300">{step.rps}</p>
        </motion.div>

        <motion.div
          animate={{ y: [0, 3, 0] }}
          transition={{ duration: 3.2, repeat: Infinity }}
          className="rounded-xl border border-indigo-500/30 bg-slate-900/90 p-3"
        >
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold">
            <Network className="h-4 w-4" />
            API Gateway
          </div>
          <p className="mt-1 font-mono text-xs text-slate-300">p95: {step.p95}</p>
        </motion.div>

        <motion.div
          animate={{ scale: step.cacheStatus === "critical" ? [1, 1.03, 1] : 1 }}
          transition={{ duration: 1, repeat: Infinity }}
          className={`rounded-xl border p-3 ${
            step.cacheStatus === "critical"
              ? "border-rose-500/60 bg-rose-950/30"
              : "border-emerald-500/30 bg-slate-900/90"
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Flame className="h-4 w-4" />
            Redis Cluster
          </div>
          <p className="mt-1 font-mono text-xs text-slate-300">
            {step.cacheStatus === "critical" ? "HIT: 4% (DOWN)" : "HIT: 96%"}
          </p>
        </motion.div>

        <motion.div
          animate={{ scale: step.dbStatus === "critical" ? [1, 1.03, 1] : 1 }}
          transition={{ duration: 0.9, repeat: Infinity }}
          className={`rounded-xl border p-3 ${
            step.dbStatus === "critical"
              ? "border-rose-500/60 bg-rose-950/30"
              : "border-blue-500/30 bg-slate-900/90"
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400">
            <Database className="h-4 w-4" />
            PostgreSQL HA
          </div>
          <p className="mt-1 font-mono text-xs text-slate-300">
            Err: {step.err}
          </p>
        </motion.div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          {step.dbStatus === "critical" ? (
            <Activity className="h-4 w-4 text-rose-400 animate-pulse" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          )}
          <span className="font-semibold text-slate-200">{step.label}:</span>
          <span className="text-slate-400">{step.note}</span>
        </div>
        <span className="flex items-center gap-1 font-mono text-[11px] text-indigo-400">
          <Cpu className="h-3.5 w-3.5" /> Deterministic Engine
        </span>
      </div>
    </div>
  );
}
