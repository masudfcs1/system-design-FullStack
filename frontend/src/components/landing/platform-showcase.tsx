"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Code2,
  Cpu,
  FileJson,
  GitBranch,
  Layers,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/primitives";

type PillarId = "hld" | "incidents" | "lld" | "interview";

interface Pillar {
  id: PillarId;
  badge: string;
  title: string;
  shortDesc: string;
  longDesc: string;
  href: string;
  cta: string;
  accent: string;
  icon: React.ReactNode;
  highlights: string[];
}

const PILLARS: Pillar[] = [
  {
    id: "hld",
    badge: "Visual Architecture Canvas",
    title: "Interactive HLD Studio",
    shortDesc: "30+ cloud components, deterministic SPOF checks & multi-format exports",
    longDesc:
      "Architect production topologies on a fluid React Flow canvas. Inspect Redis eviction policies, DB replication lag, and load balancer algorithms while our deterministic Go engine validates every edge in real time.",
    href: "/studio",
    cta: "Open HLD Studio",
    accent: "indigo",
    icon: <Layers className="h-5 w-5 text-indigo-400" />,
    highlights: [
      "30+ configurable cloud, cache, queue & storage nodes",
      "Real-time deterministic SPOF & bottleneck detection",
      "One-click PNG, SVG, PDF & JSON architecture export",
    ],
  },
  {
    id: "incidents",
    badge: "Production Outage Drills",
    title: "Incident Simulation Lab",
    shortDesc: "Diagnose live traffic spikes, pool exhaustion & cascading failures",
    longDesc:
      "Step into an active SEV-1 war room. Watch telemetry degrade tick-by-tick, inspect structured service logs, apply real architectural mitigations, and verify p95 latency and SLO recovery.",
    href: "/incidents",
    cta: "Launch Incident Lab",
    accent: "rose",
    icon: <Activity className="h-5 w-5 text-rose-400" />,
    highlights: [
      "15+ deterministic outage scenarios (Kafka lag, DB locks, cache storms)",
      "Live telemetry graphs: p95 latency, error rate, pool saturation",
      "Actionable remediations scored on MTTR & architectural rigor",
    ],
  },
  {
    id: "lld",
    badge: "Object-Oriented Design",
    title: "LLD & UML Studio",
    shortDesc: "Class diagrams, SOLID checks & multi-language reference code",
    longDesc:
      "Model entities, interfaces, composition, and concurrency primitives visually. Validate against SOLID principles and compare your model with idiomatic Go, TypeScript, Java, and Python implementations.",
    href: "/lld",
    cta: "Explore LLD Studio",
    accent: "cyan",
    icon: <Boxes className="h-5 w-5 text-cyan-400" />,
    highlights: [
      "Interactive UML class, interface & relationship modeling",
      "Automated SOLID & coupling diagnostics",
      "Production reference code in Go, TypeScript, Java & Python",
    ],
  },
  {
    id: "interview",
    badge: "Staff-Level Evaluation",
    title: "AI Mock Interviews",
    shortDesc: "Timed FAANG-style sessions with 9-axis engineering scorecards",
    longDesc:
      "Run realistic 45-minute interviews covering requirement clarification, back-of-the-envelope capacity sizing, live diagramming, deep-dive follow-ups, and structured Staff-level feedback.",
    href: "/interview",
    cta: "Start Mock Interview",
    accent: "emerald",
    icon: <Mic className="h-5 w-5 text-emerald-400" />,
    highlights: [
      "Structured phases: Clarification → Sizing → HLD → Deep Dive",
      "9-axis rubric scoring scalability, availability & trade-offs",
      "Works deterministically or augmented with Gemini / OpenAI",
    ],
  },
];

function PillarPreview({ id }: { id: PillarId }) {
  if (id === "hld") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span className="font-mono text-xs font-semibold text-white">
              Validation Report • payment-gateway.json
            </span>
          </div>
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
            94 / 100
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: "Zero Single Points of Failure", status: "PASS", detail: "Multi-AZ LB + Standby DB" },
            { label: "Read-Through Cache Layer", status: "PASS", detail: "Redis Cluster • LRU Policy" },
            { label: "Async Event Decoupling", status: "PASS", detail: "Kafka 12 Partitions" },
            { label: "Observability & Tracing", status: "WARN", detail: "Add OpenTelemetry Collector" },
          ].map((check) => (
            <div
              key={check.label}
              className="rounded-xl border border-white/[0.07] bg-[#070c18] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">{check.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    check.status === "PASS"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {check.status}
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500">{check.detail}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.07] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-indigo-200">
            <FileJson className="h-4 w-4 text-indigo-400" />
            <span>Detected Patterns:</span>
            <span className="font-mono text-[11px] text-indigo-300">
              API Gateway • Cache-Aside • CQRS
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">PNG • SVG • PDF</span>
        </div>
      </div>
    );
  }

  if (id === "incidents") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-400" />
            <span className="font-mono text-xs font-semibold text-white">
              INC-204 • Kafka Consumer Lag Spike
            </span>
          </div>
          <span className="rounded-full bg-rose-500/15 border border-rose-500/35 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-300">
            MTTR 04:12
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: "Queue Depth", value: "148,200", delta: "+410%", bad: true },
            { label: "p95 Lag", value: "14.2 s", delta: "CRITICAL", bad: true },
            { label: "Consumers", value: "4 / 12", delta: "UNDER-SCALED", bad: false },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-white/[0.07] bg-[#070c18] p-3"
            >
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                {m.label}
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                {m.value}
              </div>
              <div
                className={`mt-0.5 font-mono text-[10px] ${
                  m.bad ? "text-rose-400" : "text-amber-300"
                }`}
              >
                {m.delta}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#070c18] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 mb-2.5">
            <Wrench className="h-3.5 w-3.5 text-cyan-400" />
            Available Remediation Actions
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { name: "Scale Consumer Group to 12 Pods", applied: true },
              { name: "Enable Batch Commit (500 msgs)", applied: true },
              { name: "Route Poison Pills to DLQ", applied: false },
            ].map((act) => (
              <span
                key={act.name}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                  act.applied
                    ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
                    : "border-slate-700/80 bg-slate-900/70 text-slate-300"
                }`}
              >
                {act.applied && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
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
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-cyan-400" />
            <span className="font-mono text-xs font-semibold text-white">
              UML Blueprint • Distributed Rate Limiter
            </span>
          </div>
          <div className="flex items-center gap-1">
            {["Go", "TS", "Java", "Py"].map((lang, idx) => (
              <span
                key={lang}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  idx === 0
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/35"
                    : "bg-slate-800/80 text-slate-400"
                }`}
              >
                {lang}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]">
          <div className="rounded-xl border border-cyan-500/30 bg-[#070c18] overflow-hidden">
            <div className="border-b border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-cyan-300 font-semibold">
              «interface» RateLimitStrategy
            </div>
            <div className="p-3 space-y-1 text-slate-300">
              <div>+ allow(key: string): Decision</div>
              <div>+ remaining(key: string): int</div>
              <div>+ resetAt(key: string): Time</div>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-500/30 bg-[#070c18] overflow-hidden">
            <div className="border-b border-indigo-500/20 bg-indigo-500/10 px-3 py-1.5 text-indigo-300 font-semibold">
              TokenBucketLimiter
            </div>
            <div className="p-3 space-y-1 text-slate-300">
              <div className="text-slate-500">- store: RedisLuaStore</div>
              <div className="text-slate-500">- refillRate: float64</div>
              <div>+ allow(key: string): Decision</div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#070c18] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Code2 className="h-4 w-4 text-cyan-400" />
            <span>SOLID Check:</span>
            <span className="font-mono text-emerald-300">SRP ✓ • OCP ✓ • DIP ✓</span>
          </div>
          <span className="font-mono text-[10px] text-slate-500">Strategy Pattern</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <span className="font-mono text-xs font-semibold text-white">
            Staff Rubric Evaluation • Design Global Feed
          </span>
        </div>
        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
          L6 Strong Hire
        </span>
      </div>

      <div className="space-y-2.5">
        {[
          { axis: "Scalability & Sharding", score: 94, color: "bg-indigo-400" },
          { axis: "High Availability & Failover", score: 91, color: "bg-emerald-400" },
          { axis: "Data Modeling & Consistency", score: 88, color: "bg-sky-400" },
          { axis: "Trade-off & Cost Articulation", score: 92, color: "bg-violet-400" },
        ].map((item) => (
          <div key={item.axis}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-300">{item.axis}</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {item.score}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${item.score}%` }}
                transition={{ duration: 0.65, ease: "easeOut" }}
                className={`h-full rounded-full ${item.color}`}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-xs text-slate-300">
        <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300 block mb-1">
          Interviewer Deep-Dive Follow-up
        </span>
        &ldquo;How does your hybrid fan-out handle a celebrity account with 40M followers posting during a regional cache warm-up?&rdquo;
      </div>
    </div>
  );
}

export function PlatformShowcase() {
  const [activeId, setActiveId] = useState<PillarId>("hld");
  const active = PILLARS.find((p) => p.id === activeId) ?? PILLARS[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Pillar Selector Tabs */}
      <div className="lg:col-span-5 flex flex-col gap-2.5">
        {PILLARS.map((pillar) => {
          const isActive = pillar.id === activeId;
          return (
            <button
              key={pillar.id}
              type="button"
              onClick={() => setActiveId(pillar.id)}
              className={`group relative text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                isActive
                  ? "border-indigo-500/45 bg-[#0e172d] shadow-[0_8px_32px_-12px_rgba(99,102,241,0.35)]"
                  : "border-white/[0.07] bg-[#090f1e]/60 hover:bg-[#0c1428] hover:border-white/[0.14]"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isActive
                      ? "border-indigo-500/35 bg-indigo-500/15"
                      : "border-white/[0.08] bg-slate-900/90 group-hover:border-white/[0.15]"
                  }`}
                >
                  {pillar.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`text-sm font-semibold transition-colors ${
                        isActive ? "text-white" : "text-slate-200 group-hover:text-white"
                      }`}
                    >
                      {pillar.title}
                    </h3>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-all ${
                        isActive
                          ? "text-indigo-400 translate-x-0.5"
                          : "text-slate-600 group-hover:text-slate-400"
                      }`}
                    />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {pillar.shortDesc}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right: Dynamic Workbench Preview Card */}
      <div className="lg:col-span-7">
        <div className="hero-glow-border h-full rounded-2xl border border-white/[0.09] bg-[#090f1f]/95 p-6 sm:p-7 flex flex-col justify-between shadow-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-indigo-300">
                  <Cpu className="h-3.5 w-3.5" />
                  {active.badge}
                </div>
                <h3 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {active.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {active.longDesc}
                </p>
              </div>

              {/* Interactive visual mock */}
              <div className="rounded-xl border border-white/[0.08] bg-[#0b1224]/90 p-4 sm:p-5">
                <PillarPreview id={active.id} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {active.highlights.map((h) => (
                  <div
                    key={h}
                    className="flex items-start gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] p-2.5 text-xs text-slate-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-indigo-400 mt-0.5" />
                    <span className="leading-snug">{h}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 pt-5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              No setup required — runs directly in your browser.
            </span>
            <Link href={active.href}>
              <Button size="md">
                {active.cta}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
