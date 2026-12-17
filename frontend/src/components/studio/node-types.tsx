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
  const color = String(d.color || "#6366f1");
  const config = (d.config || {}) as Record<string, unknown>;
  const warningCount = Number(d.warningCount || 0);
  const errorCount = Number(d.errorCount || 0);

  const replicas = config.replicas ? `${config.replicas}x` : null;
  const strategy =
    typeof config.cacheStrategy === "string"
      ? config.cacheStrategy
      : typeof config.routingPolicy === "string"
      ? config.routingPolicy
      : null;

  return (
    <div
      className={`min-w-[168px] max-w-[230px] rounded-xl border bg-[#0d1526]/95 px-3 py-2.5 shadow-xl transition-all ${
        selected
          ? "border-indigo-400 ring-2 ring-indigo-500/35"
          : errorCount > 0
          ? "border-rose-500/70"
          : warningCount > 0
          ? "border-amber-500/60"
          : "border-slate-700/80 hover:border-slate-500"
      }`}
    >
      <NodeResizer
        isVisible={Boolean(selected)}
        minWidth={155}
        minHeight={64}
        lineClassName="!border-indigo-400"
        handleClassName="!bg-indigo-400 !w-2 !h-2"
      />
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-indigo-400 !border-2 !border-[#0d1526]"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!w-2 !h-2 !bg-slate-500 !border !border-[#0d1526]"
      />

      <div className="flex items-start gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10"
          style={{ backgroundColor: `${color}22`, color }}
        >
          <ComponentIcon name={icon} className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-xs font-semibold text-slate-100">
              {label}
            </span>
            {(errorCount > 0 || warningCount > 0) && (
              <span
                title={`${errorCount} errors, ${warningCount} warnings`}
                className={`flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold ${
                  errorCount > 0
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-amber-500/20 text-amber-300"
                }`}
              >
                <AlertTriangle className="h-2.5 w-2.5" />
                {errorCount + warningCount}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-400">
            <span className="font-mono uppercase">{componentType}</span>
            {replicas && (
              <span className="rounded bg-slate-800 px-1 text-indigo-300 font-mono">
                {replicas}
              </span>
            )}
          </div>
          {strategy && (
            <div className="mt-1 truncate text-[10px] text-slate-400">
              {strategy}
            </div>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-cyan-400 !border-2 !border-[#0d1526]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!w-2 !h-2 !bg-slate-500 !border !border-[#0d1526]"
      />
    </div>
  );
}

export function UmlNode({ data, selected }: NodeProps) {
  const d = (data || {}) as Record<string, unknown>;
  const label = String(d.label || "ClassName");
  const config = (d.config || {}) as Record<string, unknown>;
  const stereotype = String(config.stereotype || "class");
  const fields = Array.isArray(config.fields) ? (config.fields as string[]) : ["- id: string"];
  const methods = Array.isArray(config.methods) ? (config.methods as string[]) : ["+ execute(): void"];

  const accent =
    stereotype === "interface"
      ? "border-purple-500/60"
      : stereotype === "abstract"
      ? "border-pink-500/60"
      : "border-indigo-500/50";

  return (
    <div
      className={`min-w-[200px] rounded-xl border bg-[#0d1526] shadow-xl overflow-hidden ${
        selected ? "ring-2 ring-indigo-400 border-indigo-400" : accent
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-purple-400 !border-2 !border-[#0d1526]"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!w-2.5 !h-2.5 !bg-purple-400 !border-2 !border-[#0d1526]"
      />

      <div className="border-b border-slate-800 bg-slate-900/90 px-3 py-2 text-center">
        <div className="text-[10px] font-mono text-purple-300">
          &lt;&lt;{stereotype}&gt;&gt;
        </div>
        <div className="text-xs font-bold text-white">{label}</div>
      </div>

      {fields.length > 0 && (
        <div className="border-b border-slate-800 px-3 py-1.5 space-y-0.5">
          {fields.map((f, i) => (
            <div key={i} className="font-mono text-[10px] text-slate-300">
              {f}
            </div>
          ))}
        </div>
      )}

      <div className="px-3 py-1.5 space-y-0.5">
        {methods.map((m, i) => (
          <div key={i} className="font-mono text-[10px] text-cyan-300">
            {m}
          </div>
        ))}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-cyan-400 !border-2 !border-[#0d1526]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!w-2.5 !h-2.5 !bg-cyan-400 !border-2 !border-[#0d1526]"
      />
    </div>
  );
}

export function AnnotationNode({ data, selected }: NodeProps) {
  const d = (data || {}) as Record<string, unknown>;
  const label = String(d.label || "Architecture Note");
  const text = String(d.description || "Double-click or use Inspector to edit annotation.");
  return (
    <div
      className={`min-w-[180px] max-w-[260px] rounded-xl border bg-amber-500/10 p-3 text-amber-100 shadow-lg ${
        selected ? "border-amber-300 ring-2 ring-amber-400/30" : "border-amber-500/30"
      }`}
    >
      <NodeResizer isVisible={Boolean(selected)} minWidth={150} minHeight={70} />
      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
        <StickyNote className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="mt-1 text-[11px] text-amber-100/85 whitespace-pre-wrap">{text}</p>
    </div>
  );
}

export function GroupNode({ data, selected }: NodeProps) {
  const d = (data || {}) as Record<string, unknown>;
  const label = String(d.label || "VPC / Service Boundary");
  return (
    <div
      className={`h-full w-full min-w-[260px] min-h-[180px] rounded-2xl border-2 border-dashed bg-indigo-500/[0.03] p-3 ${
        selected ? "border-indigo-400" : "border-slate-700"
      }`}
    >
      <NodeResizer isVisible={Boolean(selected)} minWidth={220} minHeight={160} />
      <span className="rounded bg-slate-900/90 px-2 py-0.5 text-[11px] font-mono text-indigo-300 border border-slate-800">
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
