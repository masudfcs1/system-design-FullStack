"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Gauge,
  Play,
  Square,
  Terminal,
  Wrench,
  X,
} from "lucide-react";
import {
  LOAD_PROFILES,
  LoadProfileId,
  StudioRunResult,
} from "./simulation-engine";

interface RunConsoleProps {
  result: StudioRunResult | null;
  isRunning: boolean;
  loadProfile: LoadProfileId;
  customRps?: number;
  onChangeProfile: (p: LoadProfileId) => void;
  onChangeCustomRps: (rps: number | undefined) => void;
  onRun: () => void;
  onStop: () => void;
  onFocusNode: (nodeId: string) => void;
  onClose: () => void;
}

export function RunConsole({
  result,
  isRunning,
  loadProfile,
  customRps,
  onChangeProfile,
  onChangeCustomRps,
  onRun,
  onStop,
  onFocusNode,
  onClose,
}: RunConsoleProps) {
  const [expanded, setExpanded] = useState(true);
  const [tab, setTab] = useState<"telemetry" | "logs" | "fixes">("telemetry");
  const [errorsOnly, setErrorsOnly] = useState(false);

  if (!result) return null;

  const isHld = result.mode === "HLD";
  const nodeRows = Object.values(result.nodeMetrics).sort(
    (a, b) => b.utilizationPct - a.utilizationPct
  );
  const visibleLogs = errorsOnly
    ? result.logs.filter((l) => l.level === "ERROR" || l.level === "WARN")
    : result.logs;

  const statusColor =
    result.status === "HEALTHY"
      ? "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/25"
      : result.status === "DEGRADED"
      ? "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/25"
      : "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/25";

  return (
    <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex flex-col shrink-0">
      {/* Console Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#0d0d10]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${statusColor}`}
          >
            {result.status === "HEALTHY" ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <AlertTriangle className="h-3 w-3" />
            )}
            {isRunning ? "LIVE · " : ""}
            {result.status}
          </span>

          {/* Tabs */}
          <div className="inline-flex items-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 text-[11px]">
            {[
              { id: "telemetry", label: isHld ? "Telemetry" : "Entities", icon: <Gauge className="h-3 w-3" /> },
              { id: "logs", label: `Trace (${result.logs.length})`, icon: <Terminal className="h-3 w-3" /> },
              {
                id: "fixes",
                label: `Fixes (${result.recommendations.length})`,
                icon: <Wrench className="h-3 w-3" />,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id as typeof tab);
                  setExpanded(true);
                }}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                  tab === t.id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* Summary KPI Pills */}
          {isHld && (
            <div className="hidden xl:flex items-center gap-3 pl-2 border-l border-zinc-200 dark:border-zinc-800 font-mono text-[11px] tabular-nums">
              <span className="text-zinc-600 dark:text-zinc-400">
                Throughput:{" "}
                <strong className="text-zinc-950 dark:text-zinc-100">
                  {result.effectiveThroughputRps.toLocaleString()}/s
                </strong>
              </span>
              <span className="text-zinc-600 dark:text-zinc-400">
                p95:{" "}
                <strong
                  className={
                    result.endToEndLatencyMs > 250
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-zinc-950 dark:text-zinc-100"
                  }
                >
                  {result.endToEndLatencyMs} ms
                </strong>
              </span>
              <span className="text-zinc-600 dark:text-zinc-400">
                Errors:{" "}
                <strong
                  className={
                    result.errorRatePct > 1
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }
                >
                  {result.errorRatePct}%
                </strong>
              </span>
              <span className="inline-flex items-center gap-0.5 text-zinc-600 dark:text-zinc-400">
                <DollarSign className="h-3 w-3 text-zinc-400" />
                <strong className="text-zinc-950 dark:text-zinc-100">
                  ~{result.estimatedMonthlyCost.toLocaleString()}/mo
                </strong>
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isHld && (
            <>
              <select
                value={loadProfile}
                onChange={(e) => {
                  onChangeCustomRps(undefined);
                  onChangeProfile(e.target.value as LoadProfileId);
                }}
                className="h-7 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none cursor-pointer"
                title="Simulation load profile"
              >
                {LOAD_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              <div className="hidden sm:flex items-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 h-7">
                <input
                  type="number"
                  min={10}
                  max={1000000}
                  step={500}
                  value={customRps ?? ""}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    onChangeCustomRps(val ? Math.max(1, Number(val)) : undefined);
                  }}
                  placeholder="Custom RPS"
                  title="Override target RPS (or apply from Sizing tab)"
                  className="w-22 bg-transparent font-mono text-[11px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                />
                {customRps && (
                  <button
                    type="button"
                    onClick={() => onChangeCustomRps(undefined)}
                    title="Reset custom RPS"
                    className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 ml-1 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </>
          )}

          {isRunning ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-2.5 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={onRun}
              className="inline-flex h-7 items-center gap-1 rounded-md bg-zinc-950 dark:bg-zinc-100 px-2.5 text-[11px] font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              <Play className="h-3 w-3 fill-current" />
              Re-run
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            title={expanded ? "Collapse console" : "Expand console"}
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            title="Close console"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable Console Body */}
      {expanded && (
        <div className="h-44 overflow-y-auto px-3 py-2.5 bg-white dark:bg-[#0b0b0e]">
          {tab === "telemetry" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    <th className="py-1.5 pr-3">Component</th>
                    <th className="py-1.5 pr-3">Status</th>
                    {isHld ? (
                      <>
                        <th className="py-1.5 pr-3">Load / Cap</th>
                        <th className="py-1.5 pr-3">Utilization</th>
                        <th className="py-1.5 pr-3">p95</th>
                        <th className="py-1.5 pr-3">Err %</th>
                        <th className="py-1.5 text-right">Est. Cost</th>
                      </>
                    ) : (
                      <th className="py-1.5">Analysis</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 text-xs font-mono">
                  {nodeRows.map((row) => (
                    <tr
                      key={row.nodeId}
                      onClick={() => onFocusNode(row.nodeId)}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-900/60 cursor-pointer transition-colors"
                    >
                      <td className="py-1.5 pr-3 font-sans font-medium text-zinc-900 dark:text-zinc-100">
                        {row.label}
                      </td>
                      <td className="py-1.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            row.health === "critical"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                              : row.health === "degraded"
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                              : row.health === "idle"
                              ? "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                          }`}
                        >
                          {row.health}
                        </span>
                      </td>
                      {isHld ? (
                        <>
                          <td className="py-1.5 pr-3 text-zinc-600 dark:text-zinc-400 tabular-nums">
                            {row.rps.toLocaleString()} / {row.capacityRps.toLocaleString()}
                          </td>
                          <td className="py-1.5 pr-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    row.utilizationPct > 100
                                      ? "bg-rose-500"
                                      : row.utilizationPct > 75
                                      ? "bg-amber-500"
                                      : "bg-blue-600 dark:bg-blue-500"
                                  }`}
                                  style={{ width: `${Math.min(100, row.utilizationPct)}%` }}
                                />
                              </div>
                              <span className="text-[11px] tabular-nums text-zinc-700 dark:text-zinc-300">
                                {row.utilizationPct}%
                              </span>
                            </div>
                          </td>
                          <td className="py-1.5 pr-3 tabular-nums text-zinc-700 dark:text-zinc-300">
                            {row.latencyMs} ms
                          </td>
                          <td
                            className={`py-1.5 pr-3 tabular-nums ${
                              row.errorRatePct > 1
                                ? "text-rose-600 dark:text-rose-400 font-semibold"
                                : "text-zinc-500 dark:text-zinc-400"
                            }`}
                          >
                            {row.errorRatePct}%
                          </td>
                          <td className="py-1.5 text-right tabular-nums text-zinc-500 dark:text-zinc-400">
                            ${row.estimatedMonthlyCost}/mo
                          </td>
                        </>
                      ) : (
                        <td className="py-1.5 font-sans text-zinc-600 dark:text-zinc-400">
                          {row.note}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "logs" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-zinc-100 dark:border-zinc-800/80">
                <span className="font-mono text-[10px] text-zinc-500">
                  Run @ {result.timestamp} · {result.profile.label}
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={errorsOnly}
                    onChange={(e) => setErrorsOnly(e.target.checked)}
                  />
                  Warnings &amp; errors only
                </label>
              </div>
              <div className="space-y-1 font-mono text-[11px]">
                {visibleLogs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => log.nodeId && onFocusNode(log.nodeId)}
                    className={`flex items-baseline gap-2.5 rounded px-1.5 py-0.5 ${
                      log.nodeId
                        ? "hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                        : ""
                    }`}
                  >
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-600 shrink-0">
                      {log.timestamp}
                    </span>
                    <span
                      className={`shrink-0 font-semibold text-[10px] w-11 ${
                        log.level === "ERROR"
                          ? "text-rose-600 dark:text-rose-400"
                          : log.level === "WARN"
                          ? "text-amber-600 dark:text-amber-400"
                          : log.level === "PASS"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {log.level}
                    </span>
                    <span className="shrink-0 text-zinc-500 dark:text-zinc-400">
                      [{log.source}]
                    </span>
                    <span className="text-zinc-800 dark:text-zinc-200">
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "fixes" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {result.recommendations.length === 0 ? (
                <div className="col-span-2 flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-300">
                  <Activity className="h-4 w-4 shrink-0" />
                  No saturation bottlenecks detected at {result.profile.label}. Try Spike (45k RPS), Chaos Fault, or calculate Peak RPS in the Sizing tab!
                </div>
              ) : (
                result.recommendations.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => rec.nodeId && onFocusNode(rec.nodeId)}
                    className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                      rec.severity === "error"
                        ? "border-rose-200 bg-rose-50/60 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:hover:bg-rose-500/15"
                        : rec.severity === "warning"
                        ? "border-amber-200 bg-amber-50/60 hover:bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:hover:bg-amber-500/15"
                        : "border-zinc-200 bg-zinc-50 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-950 dark:text-white">
                        {rec.title}
                      </span>
                      {rec.nodeId && (
                        <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">
                          Locate →
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {rec.detail}
                    </p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
