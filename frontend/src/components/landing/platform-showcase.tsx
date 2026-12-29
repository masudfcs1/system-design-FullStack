"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Boxes,
  Check,
  Code2,
  GitBranch,
  Layers,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from "lucide-react";

type PillarId = "hld" | "incidents" | "lld" | "interview";

interface Pillar {
  id: PillarId;
  index: string;
  label: string;
  title: string;
  shortDesc: string;
  longDesc: string;
  href: string;
  cta: string;
  icon: React.ReactNode;
  highlights: string[];
}

const PILLARS: Pillar[] = [
  {
    id: "hld",
    index: "01",
    label: "Architecture Canvas",
    title: "Interactive HLD Studio",
    shortDesc: "30+ cloud nodes, deterministic SPOF rules, and PNG/SVG/PDF export.",
    longDesc:
      "Compose real-world distributed topologies on a responsive React Flow canvas. Inspect Redis eviction policies, DB replication lag, and load-balancing strategies while our Go engine validates every edge.",
    href: "/studio",
    cta: "Open HLD Studio",
    icon: <Layers className="h-4 w-4" />,
    highlights: [
      "30+ configurable cloud, cache & queue nodes",
      "Real-time deterministic SPOF detection",
      "Export to PNG, SVG, PDF & JSON",
    ],
  },
  {
    id: "incidents",
    index: "02",
    label: "Outage Simulation",
    title: "Incident Simulation Lab",
    shortDesc: "Debug traffic spikes, DB pool exhaustion & Kafka lag in real time.",
    longDesc:
      "Step into an active SEV-1 incident. Watch p95 latency and error rates climb tick-by-tick, read structured logs, deploy architectural mitigations, and verify SLO recovery.",
    href: "/incidents",
    cta: "Launch Incident Lab",
    icon: <Activity className="h-4 w-4" />,
    highlights: [
      "15+ deterministic outage scenarios",
      "Live p95 latency, error & pool telemetry",
      "Scored on MTTR & root-cause rigor",
    ],
  },
  {
    id: "lld",
    index: "03",
    label: "Object-Oriented Design",
    title: "LLD & UML Studio",
    shortDesc: "Class diagrams, SOLID diagnostics & idiomatic reference code.",
    longDesc:
      "Model interfaces, composition, and concurrency primitives visually. Run automated SOLID checks and compare against reference implementations in Go, TypeScript, Java, and Python.",
    href: "/lld",
    cta: "Explore LLD Studio",
    icon: <Boxes className="h-4 w-4" />,
    highlights: [
      "Visual UML class & interface editor",
      "Automated SOLID & coupling checks",
      "Go, TypeScript, Java & Python code",
    ],
  },
  {
    id: "interview",
    index: "04",
    label: "Staff Evaluation",
    title: "AI Mock Interviews",
    shortDesc: "Timed 45-minute interviews with 9-axis Staff Engineer scorecards.",
    longDesc:
      "Practice end-to-end FAANG-style interviews covering requirement clarification, capacity math, diagramming, deep-dive follow-ups, and structured Staff-level feedback.",
    href: "/interview",
    cta: "Start Mock Interview",
    icon: <Mic className="h-4 w-4" />,
    highlights: [
      "Clarification → Sizing → HLD → Deep Dive",
      "9-axis Staff Engineer grading rubric",
      "Deterministic + optional Gemini/OpenAI",
    ],
  },
];

function PillarPreview({ id }: { id: PillarId }) {
  if (id === "hld") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
              payment-gateway.json
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Score 94 / 100
          </span>
        </div>

        <div className="divide-y divide-zinc-200 dark:divide-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
          {[
            { label: "Zero Single Points of Failure", status: "PASS", detail: "Multi-AZ LB + Standby DB" },
            { label: "Read-Through Cache Layer", status: "PASS", detail: "Redis Cluster · LRU Policy" },
            { label: "Async Event Decoupling", status: "PASS", detail: "Kafka 12 Partitions" },
            { label: "Observability & Tracing", status: "WARN", detail: "Add OpenTelemetry Collector" },
          ].map((check) => (
            <div
              key={check.label}
              className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="font-medium text-zinc-900 dark:text-zinc-100">
                  {check.label}
                </div>
                <div className="font-mono text-[11px] text-zinc-500">
                  {check.detail}
                </div>
              </div>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  check.status === "PASS"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/25"
                    : "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/25"
                }`}
              >
                {check.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (id === "incidents") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
              INC-204 · Kafka Consumer Lag Spike
            </span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-rose-600 dark:text-rose-400">
            MTTR 04:12
          </span>
        </div>

        <div className="grid grid-cols-3 divide-x divide-zinc-200 dark:divide-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114]">
          {[
            { label: "Queue Depth", value: "148,200", delta: "+410%", bad: true },
            { label: "p95 Lag", value: "14.2 s", delta: "CRITICAL", bad: true },
            { label: "Consumers", value: "4 / 12", delta: "SCALING", bad: false },
          ].map((m) => (
            <div key={m.label} className="p-3">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                {m.label}
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-zinc-950 dark:text-zinc-100 tabular-nums">
                {m.value}
              </div>
              <div
                className={`mt-0.5 font-mono text-[10px] ${
                  m.bad
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                {m.delta}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-2.5">
            <Wrench className="h-3.5 w-3.5" />
            Remediation Runbook
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { name: "Scale consumers → 12 pods", applied: true },
              { name: "Batch commit (500 msgs)", applied: true },
              { name: "Route poison pills → DLQ", applied: false },
            ].map((act) => (
              <span
                key={act.name}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                  act.applied
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                }`}
              >
                {act.applied && <Check className="h-3 w-3" />}
                {act.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (id === "lld") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
            <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
              Distributed Rate Limiter UML
            </span>
          </div>
          <div className="flex items-center gap-1">
            {["Go", "TS", "Java", "Py"].map((lang, idx) => (
              <span
                key={lang}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  idx === 0
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold"
                    : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {lang}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
            <div className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
              «interface» RateLimitStrategy
            </div>
            <div className="p-3 space-y-1 text-zinc-600 dark:text-zinc-400">
              <div>+ allow(key: string): Decision</div>
              <div>+ remaining(key: string): int</div>
              <div>+ resetAt(key: string): Time</div>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
            <div className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
              TokenBucketLimiter
            </div>
            <div className="p-3 space-y-1 text-zinc-600 dark:text-zinc-400">
              <div className="text-zinc-400 dark:text-zinc-500">- store: RedisLuaStore</div>
              <div className="text-zinc-400 dark:text-zinc-500">- refillRate: float64</div>
              <div>+ allow(key: string): Decision</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400 px-1">
          <span className="inline-flex items-center gap-1.5">
            <Code2 className="h-3.5 w-3.5" />
            SOLID: <span className="font-mono text-emerald-600 dark:text-emerald-400">SRP · OCP · DIP passed</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-400">Strategy Pattern</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
          Staff Rubric · Design Global News Feed
        </span>
        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400">
          L6 Strong Hire
        </span>
      </div>

      <div className="space-y-3">
        {[
          { axis: "Scalability & Sharding", score: 94 },
          { axis: "High Availability & Failover", score: 91 },
          { axis: "Data Modeling & Consistency", score: 88 },
          { axis: "Trade-off Articulation", score: 92 },
        ].map((item) => (
          <div key={item.axis}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-zinc-700 dark:text-zinc-300">{item.axis}</span>
              <span className="font-mono font-semibold text-zinc-950 dark:text-zinc-100 tabular-nums">
                {item.score}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${item.score}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="h-full rounded-full bg-zinc-900 dark:bg-zinc-100"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-3.5 text-xs text-zinc-600 dark:text-zinc-300">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block mb-1">
          Follow-up Prompt
        </span>
        &ldquo;How does your hybrid fan-out handle a celebrity account with 40M followers posting during a cold cache warm-up?&rdquo;
      </div>
    </div>
  );
}

export function PlatformShowcase() {
  const [activeId, setActiveId] = useState<PillarId>("hld");
  const active = PILLARS.find((p) => p.id === activeId) ?? PILLARS[0];

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Navigation Rail */}
        <div className="lg:col-span-5 divide-y divide-zinc-200 dark:divide-zinc-800 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800">
          {PILLARS.map((pillar) => {
            const isActive = pillar.id === activeId;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => setActiveId(pillar.id)}
                className={`group relative w-full text-left p-5 transition-colors cursor-pointer ${
                  isActive
                    ? "bg-zinc-50 dark:bg-zinc-900/80"
                    : "bg-white dark:bg-[#111114] hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40"
                }`}
              >
                {/* Precision active left indicator bar */}
                {isActive && (
                  <span className="absolute inset-y-0 left-0 w-[3px] bg-blue-600 dark:bg-blue-500" />
                )}

                <div className="flex items-start gap-3.5">
                  <span
                    className={`font-mono text-[11px] font-semibold mt-0.5 ${
                      isActive
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-zinc-400 dark:text-zinc-600"
                    }`}
                  >
                    {pillar.index}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`text-sm font-semibold transition-colors ${
                          isActive
                            ? "text-zinc-950 dark:text-white"
                            : "text-zinc-700 dark:text-zinc-300 group-hover:text-zinc-950 dark:group-hover:text-white"
                        }`}
                      >
                        {pillar.title}
                      </h3>
                      <span
                        className={`transition-colors ${
                          isActive
                            ? "text-zinc-900 dark:text-zinc-100"
                            : "text-zinc-400 dark:text-zinc-600"
                        }`}
                      >
                        {pillar.icon}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {pillar.shortDesc}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Interactive Preview Surface */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-zinc-50/40 dark:bg-[#0d0d10]">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-6"
            >
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-medium">
                  {active.index} / {active.label}
                </div>
                <h3 className="mt-2 text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
                  {active.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {active.longDesc}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#09090b] p-4 sm:p-5">
                <PillarPreview id={active.id} />
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {active.highlights.map((h) => (
                  <li
                    key={h}
                    className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-400"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
                    <span className="leading-snug">{h}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          <div className="mt-7 pt-5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-500">
              Runs directly in the browser — zero local setup.
            </span>
            <Link
              href={active.href}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
            >
              {active.cta}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
