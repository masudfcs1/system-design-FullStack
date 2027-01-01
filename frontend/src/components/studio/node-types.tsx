"use client";

import React from "react";
import { Handle, NodeProps, NodeResizer, Position } from "@xyflow/react";
import {
  Activity,
  AlertTriangle,
  Archive,
  BarChart3,
  Box,
  Boxes,
  BoxSelect,
  CheckCircle2,
  Cloud,
  CloudCog,
  CloudLightning,
  Compass,
  Cpu,
  Database,
  FileText,
  Flame,
  FolderOpen,
  Gauge,
  GitFork,
  Globe,
  HardDrive,
  HardDriveDownload,
  HeartPulse,
  Inbox,
  Layers,
  Layers3,
  ListChecks,
  Lock,
  Mail,
  MonitorSmartphone,
  Network,
  Package,
  Radio,
  Radar,
  Search,
  Server,
  Shapes,
  Share2,
  Shield,
  Ship,
  Sliders,
  StickyNote,
  Table2,
  Waves,
  Zap,
} from "lucide-react";
import type { NodeSimMetric } from "./simulation-engine";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  MonitorSmartphone,
  Globe,
  Zap,
  GitFork,
  Shield,
  Network,
  Server,
  Cpu,
  Database,
  Layers,
  HardDrive,
  Table2,
  Flame,
  Search,
  Activity,
  Mail,
  Inbox,
  Radio,
  Share2,
  Archive,
  HardDriveDownload,
  FolderOpen,
  Waves,
  Boxes,
  Box,
  Compass,
  Sliders,
  Lock,
  Gauge,
  BarChart3,
  Radar,
  FileText,
  HeartPulse,
  Ship,
  Package,
  Cloud,
  CloudCog,
  CloudLightning,
  BoxSelect,
  Shapes,
  Layers3,
  ListChecks,
};

export function ComponentIcon({
  name,
  className = "h-4 w-4",
}: {
  name?: string;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || Cpu;
  return <Icon className={className} />;
}

export function SystemNode({ data, selected }: NodeProps) {
  const d = (data || {}) as Record<string, unknown>;
  const label = String(d.label || "Component");
  const componentType = String(d.componentType || "app-server");
  const icon = String(d.icon || "Cpu");
  const color = String(d.color || "#2563eb");
  const config = (d.config || {}) as Record<string, unknown>;
  const warningCount = Number(d.warningCount || 0);
  const errorCount = Number(d.errorCount || 0);
  const simMetric = d.simMetric as NodeSimMetric | undefined;

  const replicas = config.replicas ? `${config.replicas}x` : null;
  const strategy =
    typeof config.cacheStrategy === "string"
      ? config.cacheStrategy
      : typeof config.routingPolicy === "string"
      ? config.routingPolicy
      : null;

  const simBorder =
    simMetric?.health === "critical"
      ? "border-rose-500 ring-2 ring-rose-500/25"
      : simMetric?.health === "degraded"
      ? "border-amber-500 ring-2 ring-amber-500/20"
      : simMetric?.health === "healthy"
      ? "border-emerald-500/60 dark:border-emerald-500/50"
      : null;

  return (
    <div
      className={`min-w-[176px] max-w-[240px] rounded-xl border bg-white dark:bg-[#141418] px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_6px_16px_-10px_rgba(0,0,0,0.14)] dark:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.7)] transition-all ${
        selected
          ? "border-blue-600 dark:border-blue-400 ring-2 ring-blue-500/25"
          : simBorder
          ? simBorder
          : errorCount > 0
          ? "border-rose-400 dark:border-rose-500/70"
          : warningCount > 0
          ? "border-amber-400 dark:border-amber-500/60"
          : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
      }`}
    >
      <NodeResizer
        isVisible={Boolean(selected)}
        minWidth={160}
        minHeight={64}
        lineClassName="!border-blue-500"
        handleClassName="!bg-blue-500 !w-2 !h-2"
      />
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-blue-600 dark:!bg-blue-400 !border-2 !border-white dark:!border-[#141418]"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!w-2 !h-2 !bg-zinc-400 dark:!bg-zinc-500 !border !border-white dark:!border-[#141418]"
      />

      <div className="flex items-start gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/[0.06] dark:border-white/[0.08]"
          style={{ backgroundColor: `${color}18`, color }}
        >
          <ComponentIcon name={icon} className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-xs font-semibold text-zinc-950 dark:text-zinc-100">
              {label}
            </span>
            {(errorCount > 0 || warningCount > 0) && (
              <span
                title={`${errorCount} errors, ${warningCount} warnings`}
                className={`flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold ${
                  errorCount > 0
                    ? "bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                    : "bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                }`}
              >
                <AlertTriangle className="h-2.5 w-2.5" />
                {errorCount + warningCount}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-zinc-500 dark:text-zinc-400">
            <span className="font-mono uppercase">{componentType}</span>
            {replicas && (
              <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-1 text-zinc-700 dark:text-zinc-300 font-mono font-medium">
                {replicas}
              </span>
            )}
          </div>
          {strategy && !simMetric && (
            <div className="mt-1 truncate text-[10px] text-zinc-500 dark:text-zinc-400">
              {strategy}
            </div>
          )}
        </div>
      </div>

      {/* Live Run Telemetry Strip */}
      {simMetric && (
        <div className="mt-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/90 space-y-1">
          <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
            <span className="text-zinc-600 dark:text-zinc-400">
              {simMetric.health === "idle"
                ? "IDLE"
                : `${simMetric.rps >= 1000 ? (simMetric.rps / 1000).toFixed(1) + "k" : simMetric.rps}/s`}
            </span>
            <span
              className={`font-semibold ${
                simMetric.health === "critical"
                  ? "text-rose-600 dark:text-rose-400"
                  : simMetric.health === "degraded"
                  ? "text-amber-600 dark:text-amber-400"
                  : simMetric.health === "idle"
                  ? "text-zinc-400 dark:text-zinc-500"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {simMetric.health === "idle"
                ? "0%"
                : `${simMetric.latencyMs}ms · ${simMetric.utilizationPct}%`}
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                simMetric.health === "critical"
                  ? "bg-rose-500"
                  : simMetric.health === "degraded"
                  ? "bg-amber-500"
                  : simMetric.health === "idle"
                  ? "bg-zinc-300 dark:bg-zinc-700"
                  : "bg-emerald-500"
              }`}
              style={{ width: `${Math.min(100, simMetric.utilizationPct)}%` }}
            />
          </div>
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-emerald-500 dark:!bg-emerald-400 !border-2 !border-white dark:!border-[#141418]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!w-2 !h-2 !bg-zinc-400 dark:!bg-zinc-500 !border !border-white dark:!border-[#141418]"
      />
    </div>
  );
}

function UmlMemberRow({
  line,
  isMethod = false,
}: {
  line: string;
  isMethod?: boolean;
}) {
  const trimmed = line.trim();
  const first = trimmed.charAt(0);
  const hasVis = first === "+" || first === "-" || first === "#";
  const body = hasVis ? trimmed.slice(1).trim() : trimmed;
  const visColor =
    first === "+"
      ? "text-emerald-600 dark:text-emerald-400"
      : first === "-"
      ? "text-rose-600 dark:text-rose-400"
      : first === "#"
      ? "text-amber-600 dark:text-amber-400"
      : "text-zinc-400";

  return (
    <div className="flex items-baseline gap-1.5 font-mono text-[10px] leading-relaxed">
      {hasVis && (
        <span className={`font-bold shrink-0 w-2.5 text-center ${visColor}`}>
          {first}
        </span>
      )}
      <span
        className={
          isMethod
            ? "text-zinc-900 dark:text-zinc-100"
            : "text-zinc-600 dark:text-zinc-300"
        }
      >
        {body}
      </span>
    </div>
  );
}

export function UmlNode({ data, selected }: NodeProps) {
  const d = (data || {}) as Record<string, unknown>;
  const label = String(d.label || "ClassName");
  const config = (d.config || {}) as Record<string, unknown>;
  const stereotype = String(config.stereotype || "class").toLowerCase();
  const fields = Array.isArray(config.fields)
    ? (config.fields as string[]).filter((s) => s.trim().length > 0)
    : stereotype === "interface"
    ? []
    : ["- id: string"];
  const methods = Array.isArray(config.methods)
    ? (config.methods as string[]).filter((s) => s.trim().length > 0)
    : stereotype === "enum"
    ? []
    : ["+ execute(): void"];
  const simMetric = d.simMetric as NodeSimMetric | undefined;

  const stereoStyles: Record<
    string,
    { border: string; headerBg: string; badge: string }
  > = {
    interface: {
      border: "border-emerald-300/90 dark:border-emerald-500/45",
      headerBg: "bg-emerald-50/70 dark:bg-emerald-500/10",
      badge: "text-emerald-700 dark:text-emerald-400",
    },
    abstract: {
      border: "border-amber-300/90 dark:border-amber-500/45",
      headerBg: "bg-amber-50/70 dark:bg-amber-500/10",
      badge: "text-amber-700 dark:text-amber-400",
    },
    enum: {
      border: "border-zinc-300 dark:border-zinc-700",
      headerBg: "bg-zinc-100/90 dark:bg-zinc-800/80",
      badge: "text-zinc-600 dark:text-zinc-300",
    },
    service: {
      border: "border-blue-300/90 dark:border-blue-500/45",
      headerBg: "bg-blue-50/70 dark:bg-blue-500/10",
      badge: "text-blue-700 dark:text-blue-400",
    },
    controller: {
      border: "border-blue-300/90 dark:border-blue-500/45",
      headerBg: "bg-blue-50/70 dark:bg-blue-500/10",
      badge: "text-blue-700 dark:text-blue-400",
    },
    repository: {
      border: "border-cyan-300/90 dark:border-cyan-500/45",
      headerBg: "bg-cyan-50/70 dark:bg-cyan-500/10",
      badge: "text-cyan-700 dark:text-cyan-400",
    },
  };

  const style = stereoStyles[stereotype] || {
    border: "border-zinc-200 dark:border-zinc-800",
    headerBg: "bg-zinc-50 dark:bg-zinc-900/90",
    badge: "text-blue-600 dark:text-blue-400",
  };

  const accent =
    simMetric?.health === "critical"
      ? "border-rose-500 ring-2 ring-rose-500/20"
      : simMetric?.health === "degraded"
      ? "border-amber-500 ring-2 ring-amber-500/20"
      : style.border;

  return (
    <div
      className={`min-w-[220px] max-w-[290px] rounded-xl border bg-white dark:bg-[#141418] shadow-[0_2px_10px_-4px_rgba(0,0,0,0.08)] dark:shadow-xl overflow-hidden transition-all ${
        selected
          ? "ring-2 ring-blue-500/30 border-blue-600 dark:border-blue-400"
          : accent
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-blue-600 dark:!bg-blue-400 !border-2 !border-white dark:!border-[#141418]"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!w-2.5 !h-2.5 !bg-blue-600 dark:!bg-blue-400 !border-2 !border-white dark:!border-[#141418]"
      />

      <div
        className={`border-b border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-center relative ${style.headerBg}`}
      >
        <div className={`text-[10px] font-mono font-medium ${style.badge}`}>
          &laquo;{stereotype}&raquo;
        </div>
        <div
          className={`text-xs font-bold text-zinc-950 dark:text-white tracking-tight ${
            stereotype === "abstract" || stereotype === "interface" ? "italic" : ""
          }`}
        >
          {label}
        </div>
        {simMetric && (
          <span className="absolute right-2 top-2">
            {simMetric.health === "healthy" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <AlertTriangle
                className={`h-3.5 w-3.5 ${
                  simMetric.health === "critical" ? "text-rose-500" : "text-amber-500"
                }`}
              />
            )}
          </span>
        )}
      </div>

      {fields.length > 0 && (
        <div className="border-b border-zinc-100 dark:border-zinc-800/90 px-3 py-2 space-y-0.5">
          {fields.map((f, i) => (
            <UmlMemberRow key={i} line={f} />
          ))}
        </div>
      )}

      {methods.length > 0 && (
        <div className="px-3 py-2 space-y-0.5">
          {methods.map((m, i) => (
            <UmlMemberRow key={i} line={m} isMethod />
          ))}
        </div>
      )}

      <div className="border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/50 px-3 py-1 flex items-center justify-between font-mono text-[9px] text-zinc-400 dark:text-zinc-500">
        <span>
          {stereotype === "enum"
            ? `${fields.length} values`
            : `${fields.length} attr · ${methods.length} ops`}
        </span>
        <span className="uppercase">{stereotype}</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-emerald-500 dark:!bg-emerald-400 !border-2 !border-white dark:!border-[#141418]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!w-2.5 !h-2.5 !bg-emerald-500 dark:!bg-emerald-400 !border-2 !border-white dark:!border-[#141418]"
      />
    </div>
  );
}

export function AnnotationNode({ data, selected }: NodeProps) {
  const d = (data || {}) as Record<string, unknown>;
  const label = String(d.label || "Architecture Note");
  const text = String(
    d.description || "Use the Inspector to document trade-offs or SLA targets."
  );
  return (
    <div
      className={`min-w-[180px] max-w-[260px] rounded-xl border bg-amber-50/90 dark:bg-amber-500/10 p-3 text-amber-950 dark:text-amber-100 shadow-sm ${
        selected
          ? "border-amber-500 ring-2 ring-amber-400/30"
          : "border-amber-300/80 dark:border-amber-500/30"
      }`}
    >
      <NodeResizer isVisible={Boolean(selected)} minWidth={150} minHeight={70} />
      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
        <StickyNote className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="mt-1 text-[11px] text-amber-900/80 dark:text-amber-100/85 whitespace-pre-wrap">
        {text}
      </p>
    </div>
  );
}

export function GroupNode({ data, selected }: NodeProps) {
  const d = (data || {}) as Record<string, unknown>;
  const label = String(d.label || "VPC / Service Boundary");
  return (
    <div
      className={`h-full w-full min-w-[260px] min-h-[180px] rounded-2xl border-2 border-dashed bg-zinc-900/[0.02] dark:bg-white/[0.02] p-3 ${
        selected
          ? "border-blue-500"
          : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <NodeResizer isVisible={Boolean(selected)} minWidth={220} minHeight={160} />
      <span className="rounded bg-white dark:bg-zinc-900 px-2 py-0.5 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 shadow-2xs">
        {label}
      </span>
    </div>
  );
}

export const STUDIO_NODE_TYPES = {
  systemNode: SystemNode,
  umlNode: UmlNode,
  annotation: AnnotationNode,
  group: GroupNode,
};
