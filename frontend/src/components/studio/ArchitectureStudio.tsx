"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  MarkerType,
  MiniMap,
  Node,
  OnConnect,
  ReactFlow,
  ReactFlowInstance,
  SelectionMode,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { toPng, toSvg } from "html-to-image";
import { jsPDF } from "jspdf";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  History,
  Layers,
  Plus,
  Redo2,
  Save,
  Search,
  Sparkles,
  StickyNote,
  SquareDashed,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import {
  AIReviewReport,
  ComponentDefinition,
  ValidationReport,
} from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { ComponentIcon, STUDIO_NODE_TYPES } from "./node-types";

export interface LayerItem {
  id: string;
  name: string;
  visible: boolean;
}

interface ArchitectureVersion {
  id: string;
  versionNumber: number;
  label: string;
  createdAt: string;
}

interface ArchitectureStudioProps {
  mode?: "HLD" | "LLD";
  architectureId?: string | null;
  initialTitle?: string;
  initialNodes?: Node[];
  initialEdges?: Edge[];
  initialLayers?: LayerItem[];
  problemContext?: string;
  compact?: boolean;
  onSaved?: (archId: string) => void;
  onSubmitSolution?: (nodes: Node[], edges: Edge[]) => Promise<void>;
  submitLabel?: string;
}

const DEFAULT_LAYERS: LayerItem[] = [
  { id: "default", name: "Core Architecture", visible: true },
  { id: "data", name: "Data & Persistence", visible: true },
  { id: "observability", name: "Observability & Edge", visible: true },
];

export function ArchitectureStudio({
  mode = "HLD",
  architectureId: propArchId = null,
  initialTitle = "Untitled Architecture",
  initialNodes = [],
  initialEdges = [],
  initialLayers = DEFAULT_LAYERS,
  problemContext = "",
  compact = false,
  onSaved,
  onSubmitSolution,
  submitLabel = "Submit Solution",
}: ArchitectureStudioProps) {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);

  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);

  const [archId, setArchId] = useState<string | null>(propArchId);
  const [title, setTitle] = useState(initialTitle);
  const [isPublic, setIsPublic] = useState(false);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initialEdges);
  const [layers, setLayers] = useState<LayerItem[]>(
    initialLayers.length ? initialLayers : DEFAULT_LAYERS
  );
  const [activeLayerId, setActiveLayerId] = useState("default");

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Undo / Redo + Clipboard
  const [history, setHistory] = useState<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const [redoStack, setRedoStack] = useState<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const [clipboard, setClipboard] = useState<Node[]>([]);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    nodeId: string;
  } | null>(null);

  // Save & Validation state
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "unsaved">("idle");
  const [validation, setValidation] = useState<ValidationReport | null>(null);
  const [aiReview, setAiReview] = useState<AIReviewReport | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState<ArchitectureVersion[]>([]);
  const [rightTab, setRightTab] = useState<"inspector" | "validation" | "layers">("inspector");
  const [submitting, setSubmitting] = useState(false);

  // Sync props when switching architectures or problems
  useEffect(() => {
    setArchId(propArchId);
    setTitle(initialTitle);
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSaveState("idle");
  }, [propArchId, initialTitle, initialNodes, initialEdges, setNodes, setEdges]);

  // Load component library from Go API
  const { data: components = [] } = useQuery({
    queryKey: ["studio-components", mode],
    queryFn: () =>
      apiFetch<ComponentDefinition[]>(`/studio/components?kind=${mode}`),
  });

  const componentMap = useMemo(() => {
    const m = new Map<string, ComponentDefinition>();
    for (const c of components) m.set(c.id, c);
    return m;
  }, [components]);

  const categories = useMemo(() => {
    const set = new Set<string>(["ALL"]);
    components.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [components]);

  const filteredComponents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return components.filter((c) => {
      if (categoryFilter !== "ALL" && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [components, searchTerm, categoryFilter]);

  const pushHistorySnapshot = useCallback(() => {
    setHistory((h) => [...h.slice(-24), { nodes, edges }]);
    setRedoStack([]);
    setSaveState("unsaved");
  }, [nodes, edges]);

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [...r, { nodes, edges }]);
    setNodes(prev.nodes);
    setEdges(prev.edges);
    setHistory((h) => h.slice(0, -1));
  }, [history, nodes, edges, setNodes, setEdges]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, { nodes, edges }]);
    setNodes(next.nodes);
    setEdges(next.edges);
    setRedoStack((r) => r.slice(0, -1));
  }, [redoStack, nodes, edges, setNodes, setEdges]);

  const handleCopy = useCallback(() => {
    const sel = nodes.filter((n) => n.selected || n.id === selectedNodeId);
    if (sel.length > 0) {
      setClipboard(sel);
      pushToast({ title: `Copied ${sel.length} component(s)`, variant: "info" });
    }
  }, [nodes, selectedNodeId, pushToast]);

  const handlePaste = useCallback(() => {
    if (clipboard.length === 0) return;
    pushHistorySnapshot();
    const cloned = clipboard.map((n) => ({
      ...n,
      id: `${n.id}-copy-${Date.now().toString(36).slice(-4)}`,
      selected: true,
      position: { x: n.position.x + 40, y: n.position.y + 40 },
    }));
    setNodes((nds) => [...nds.map((x) => ({ ...x, selected: false })), ...cloned]);
  }, [clipboard, pushHistorySnapshot, setNodes]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT"
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        e.preventDefault();
        handleCopy();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        e.preventDefault();
        handlePaste();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo, handleCopy, handlePaste]);

  // Deterministic live validation against Go backend
  const runValidation = useCallback(async () => {
    try {
      const report = await apiFetch<ValidationReport>("/studio/validate", {
        method: "POST",
        body: JSON.stringify({ kind: mode, nodes, edges }),
      });
      setValidation(report);

      // Annotate nodes with finding counts
      const errs = new Map<string, number>();
      const warns = new Map<string, number>();
      for (const f of report.findings || []) {
        if (!f.nodeId) continue;
        if (f.severity === "error") errs.set(f.nodeId, (errs.get(f.nodeId) || 0) + 1);
        else warns.set(f.nodeId, (warns.get(f.nodeId) || 0) + 1);
      }
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          data: {
            ...n.data,
            errorCount: errs.get(n.id) || 0,
            warningCount: warns.get(n.id) || 0,
          },
        }))
      );
      return report;
    } catch {
      return null;
    }
  }, [mode, nodes, edges, setNodes]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (nodes.length > 0) {
        void runValidation();
      }
    }, 650);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes.length, edges.length, mode]);

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      pushHistorySnapshot();
      const defaultLabel = mode === "LLD" ? "Association" : "HTTPS";
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            animated: mode === "HLD",
            label: defaultLabel,
            markerEnd: { type: MarkerType.ArrowClosed, color: "#6366f1" },
            style: { stroke: "#6366f1", strokeWidth: 2 },
          },
          eds
        )
      );
    },
    [mode, pushHistorySnapshot, setEdges]
  );

  const addComponentAt = useCallback(
    (comp: ComponentDefinition, pos?: { x: number; y: number }) => {
      pushHistorySnapshot();
      const id = `${comp.id}-${Date.now().toString(36).slice(-5)}`;
      const position = pos || {
        x: 160 + (nodes.length % 4) * 180,
        y: 120 + Math.floor(nodes.length / 4) * 120,
      };
      const newNode: Node = {
        id,
        type: mode === "LLD" ? "umlNode" : "systemNode",
        position,
        data: {
          componentType: comp.id,
          label: comp.name,
          icon: comp.icon,
          color: comp.color,
          layerId: activeLayerId,
          description: comp.description,
          config: { ...(comp.defaultConfig || {}) },
        },
      };
      setNodes((nds) => [...nds, newNode]);
      setSelectedNodeId(id);
    },
    [activeLayerId, mode, nodes.length, pushHistorySnapshot, setNodes]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const compId = e.dataTransfer.getData("application/systemforge-component");
      if (!compId || !rfInstance) return;
      const comp = componentMap.get(compId);
      if (!comp) return;
      const position = rfInstance.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      addComponentAt(comp, position);
    },
    [rfInstance, componentMap, addComponentAt]
  );

  const addAnnotation = () => {
    pushHistorySnapshot();
    const id = `note-${Date.now().toString(36).slice(-5)}`;
    setNodes((nds) => [
      ...nds,
      {
        id,
        type: "annotation",
        position: { x: 240, y: 80 },
        data: {
          label: "Design Trade-off",
          description: "Explain consistency, TTL, or failover choice here.",
          layerId: activeLayerId,
        },
      },
    ]);
    setSelectedNodeId(id);
  };

  const addGroupBox = () => {
    pushHistorySnapshot();
    const id = `group-${Date.now().toString(36).slice(-5)}`;
    setNodes((nds) => [
      {
        id,
        type: "group",
        position: { x: 100, y: 100 },
        style: { width: 420, height: 260, zIndex: -1 },
        data: { label: "Private VPC / Bounded Context", layerId: activeLayerId },
      },
      ...nds,
    ]);
    setSelectedNodeId(id);
  };

  const saveArchitecture = useCallback(
    async (saveVersion = false, versionLabel = "") => {
      if (!user) {
        pushToast({
          title: "Sign in to save blueprints",
          description: "Your diagram can still be exported as PNG/SVG/PDF/JSON.",
          variant: "warning",
        });
        return;
      }
      setSaveState("saving");
      try {
        const payload = {
          title,
          kind: mode,
          isPublic,
          nodes,
          edges,
          layers,
          saveVersion,
          versionLabel,
        };
        if (archId) {
          await apiFetch(`/architectures/${archId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          });
        } else {
          const created = await apiFetch<{ id: string }>("/architectures", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          setArchId(created.id);
          onSaved?.(created.id);
        }
        setSaveState("saved");
        if (saveVersion) {
          pushToast({ title: "Snapshot saved to version history", variant: "success" });
        }
      } catch (err) {
        setSaveState("unsaved");
        pushToast({
          title: "Save failed",
          description: err instanceof Error ? err.message : "Error",
          variant: "error",
        });
      }
    },
    [user, title, mode, isPublic, nodes, edges, layers, archId, onSaved, pushToast]
  );

  // Autosave when user owns an open architecture
  useEffect(() => {
    if (!archId || saveState !== "unsaved" || !user) return;
    const t = setTimeout(() => {
      void saveArchitecture(false);
    }, 2500);
    return () => clearTimeout(t);
  }, [archId, saveState, user, saveArchitecture]);

  const loadVersions = async () => {
    if (!archId) {
      pushToast({ title: "Save diagram first to view version history", variant: "info" });
      return;
    }
    try {
      const data = await apiFetch<{ versions?: ArchitectureVersion[] }>(
        `/architectures/${archId}`
      );
      setVersions(data.versions || []);
      setVersionsOpen(true);
    } catch {
      pushToast({ title: "Could not load versions", variant: "error" });
    }
  };

  const restoreVersion = async (verId: string) => {
    if (!archId) return;
    try {
      const restored = await apiFetch<{
        nodes: Node[];
        edges: Edge[];
        layers: LayerItem[];
      }>(`/architectures/${archId}/restore/${verId}`, { method: "POST" });
      setNodes(restored.nodes || []);
      setEdges(restored.edges || []);
      if (Array.isArray(restored.layers)) setLayers(restored.layers);
      setVersionsOpen(false);
      pushToast({ title: "Restored architecture snapshot", variant: "success" });
    } catch {
      pushToast({ title: "Restore failed", variant: "error" });
    }
  };

  const runAIReview = async () => {
    try {
      const res = await apiFetch<AIReviewReport>("/ai/review", {
        method: "POST",
        body: JSON.stringify({
          title,
          problemContext,
          kind: mode,
          nodes,
          edges,
        }),
      });
      setAiReview(res);
      setReviewOpen(true);
    } catch (err) {
      pushToast({
        title: "Review failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const exportDiagram = async (fmt: "png" | "svg" | "pdf" | "json") => {
    if (fmt === "json") {
      const blob = new Blob(
        [JSON.stringify({ title, kind: mode, layers, nodes, edges }, null, 2)],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.toLowerCase().replace(/\s+/g, "-")}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const el = canvasWrapperRef.current;
    if (!el) return;
    try {
      if (fmt === "svg") {
        const dataUrl = await toSvg(el, { backgroundColor: "#070b14" });
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `${title.toLowerCase().replace(/\s+/g, "-")}.svg`;
        a.click();
      } else {
        const dataUrl = await toPng(el, {
          backgroundColor: "#070b14",
          pixelRatio: 2,
        });
        if (fmt === "png") {
          const a = document.createElement("a");
          a.href = dataUrl;
          a.download = `${title.toLowerCase().replace(/\s+/g, "-")}.png`;
          a.click();
        } else {
          const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [1200, 720] });
          pdf.addImage(dataUrl, "PNG", 20, 20, 1160, 680);
          pdf.save(`${title.toLowerCase().replace(/\s+/g, "-")}.pdf`);
        }
      }
      pushToast({ title: `Exported as ${fmt.toUpperCase()}`, variant: "success" });
    } catch {
      pushToast({ title: "Export failed", variant: "error" });
    }
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.nodes)) {
          pushHistorySnapshot();
          setNodes(parsed.nodes);
          setEdges(Array.isArray(parsed.edges) ? parsed.edges : []);
          if (parsed.title) setTitle(parsed.title);
          pushToast({ title: "Imported architecture JSON", variant: "success" });
        }
      } catch {
        pushToast({ title: "Invalid JSON file", variant: "error" });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );
  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) || null,
    [edges, selectedEdgeId]
  );
  const selectedCompDef = selectedNode
    ? componentMap.get(String(selectedNode.data?.componentType || ""))
    : undefined;

  const visibleLayerSet = useMemo(
    () => new Set(layers.filter((l) => l.visible).map((l) => l.id)),
    [layers]
  );

  const displayNodes = useMemo(
    () =>
      nodes.map((n) => {
        const lid = String(n.data?.layerId || "default");
        return { ...n, hidden: !visibleLayerSet.has(lid) && visibleLayerSet.size > 0 };
      }),
    [nodes, visibleLayerSet]
  );

  const updateSelectedNodeData = (patch: Record<string, unknown>) => {
    if (!selectedNodeId) return;
    setSaveState("unsaved");
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNodeId
          ? { ...n, data: { ...n.data, ...patch } }
          : n
      )
    );
  };

  const updateSelectedNodeConfig = (key: string, value: unknown) => {
    if (!selectedNodeId) return;
    setSaveState("unsaved");
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== selectedNodeId) return n;
        const prevCfg = (n.data?.config || {}) as Record<string, unknown>;
        return {
          ...n,
          data: {
            ...n.data,
            config: { ...prevCfg, [key]: value },
          },
        };
      })
    );
  };

  return (
    <div
      className={`flex flex-col rounded-xl border border-slate-800 bg-[#080d1a] overflow-hidden ${
        compact ? "h-[680px]" : "h-[calc(100vh-4.5rem)]"
      }`}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0b1120] px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant="purple">{mode}</Badge>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaveState("unsaved");
            }}
            className="bg-transparent text-sm font-semibold text-white border border-transparent hover:border-slate-700 focus:border-indigo-500 rounded px-2 py-1 focus:outline-none w-48 sm:w-64 truncate"
          />
          <span className="hidden md:inline text-[11px] font-mono text-slate-500">
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
              ? "Saved"
              : saveState === "unsaved"
              ? "Unsaved changes"
              : "Ready"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={handleUndo} disabled={!history.length} title="Undo (Ctrl+Z)">
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleRedo} disabled={!redoStack.length} title="Redo (Ctrl+Y)">
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleCopy} title="Copy (Ctrl+C)">
            <ClipboardCopy className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={addAnnotation} title="Add Note">
            <StickyNote className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Note</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={addGroupBox} title="Add Group Container">
            <SquareDashed className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Group</span>
          </Button>

          <div className="h-5 w-px bg-slate-800 mx-1" />

          <Button variant="secondary" size="sm" onClick={runValidation}>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Validate {validation ? `(${validation.score})` : ""}
          </Button>
          <Button variant="secondary" size="sm" onClick={runAIReview}>
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            AI Review
          </Button>

          <Button variant="outline" size="sm" onClick={() => saveArchitecture(true)}>
            <Save className="h-3.5 w-3.5" />
            Save
          </Button>
          <Button variant="ghost" size="sm" onClick={loadVersions} title="Version History">
            <History className="h-3.5 w-3.5" />
          </Button>

          <div className="relative group">
            <Button variant="ghost" size="sm">
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
            <div className="hidden group-hover:block absolute right-0 top-full pt-1 z-50">
              <div className="w-36 rounded-lg border border-slate-700 bg-[#0d1424] p-1 shadow-xl">
                {(["png", "svg", "pdf", "json"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => exportDiagram(fmt)}
                    className="block w-full rounded px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-slate-800 uppercase cursor-pointer"
                  >
                    Export {fmt}
                  </button>
                ))}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center gap-1.5 rounded px-2.5 py-1.5 text-left text-xs text-indigo-300 hover:bg-slate-800 cursor-pointer"
                >
                  <Upload className="h-3 w-3" /> Import JSON
                </button>
              </div>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJSON}
            className="hidden"
          />

          {onSubmitSolution && (
            <Button
              size="sm"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                try {
                  await onSubmitSolution(nodes, edges);
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {submitting ? "Evaluating..." : submitLabel}
            </Button>
          )}
        </div>
      </div>

      {/* Main 3-Pane Studio */}
      <div className="flex-1 flex min-h-0">
        {/* Left: Searchable Component Library */}
        <aside className="w-64 shrink-0 border-r border-slate-800 bg-[#0a101d] flex flex-col min-h-0">
          <div className="p-3 border-b border-slate-800 space-y-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search components..."
                className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                    categoryFilter === cat
                      ? "bg-indigo-500/25 text-indigo-300 border border-indigo-500/40"
                      : "bg-slate-900 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {filteredComponents.map((c) => (
              <div
                key={c.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/systemforge-component", c.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onClick={() => addComponentAt(c)}
                title="Drag onto canvas or click to add"
                className="flex items-center gap-2.5 rounded-lg border border-slate-800/80 bg-slate-900/60 p-2 hover:border-indigo-500/50 hover:bg-slate-800/70 transition cursor-grab active:cursor-grabbing"
              >
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                  style={{ backgroundColor: `${c.color}20`, color: c.color }}
                >
                  <ComponentIcon name={c.icon} className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-slate-200">
                    {c.name}
                  </div>
                  <div className="truncate text-[10px] text-slate-500">
                    {c.category}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Center: React Flow Canvas */}
        <div
          ref={canvasWrapperRef}
          className="relative flex-1 min-w-0 bg-[#070b14]"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
          }}
          onDrop={onDrop}
          onClick={() => setContextMenu(null)}
        >
          <ReactFlow
            nodes={displayNodes}
            edges={edges}
            nodeTypes={STUDIO_NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onInit={setRfInstance}
            onNodeClick={(_, n) => {
              setSelectedNodeId(n.id);
              setSelectedEdgeId(null);
              setRightTab("inspector");
            }}
            onEdgeClick={(_, e) => {
              setSelectedEdgeId(e.id);
              setSelectedNodeId(null);
              setRightTab("inspector");
            }}
            onNodeContextMenu={(ev, n) => {
              ev.preventDefault();
              setSelectedNodeId(n.id);
              setContextMenu({ x: ev.clientX, y: ev.clientY, nodeId: n.id });
            }}
            selectionOnDrag
            selectionMode={SelectionMode.Partial}
            fitView
            deleteKeyCode={["Backspace", "Delete"]}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color="#1e293b"
            />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>

          {/* Floating Validation Pill */}
          {validation && (
            <button
              onClick={() => setRightTab("validation")}
              className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/90 backdrop-blur px-3 py-1.5 text-xs shadow-lg hover:border-indigo-500/50 cursor-pointer"
            >
              {validation.status === "HEALTHY" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span className="font-semibold text-white">
                Score {validation.score}/100
              </span>
              <span className="text-slate-400">
                • {validation.findings.length} insights
              </span>
            </button>
          )}

          {/* Context Menu */}
          {contextMenu && (
            <div
              style={{ top: contextMenu.y, left: contextMenu.x }}
              className="fixed z-50 w-44 rounded-lg border border-slate-700 bg-[#0d1424] p-1 shadow-2xl"
            >
              <button
                onClick={() => {
                  const target = nodes.find((n) => n.id === contextMenu.nodeId);
                  if (target) {
                    pushHistorySnapshot();
                    setNodes((nds) => [
                      ...nds,
                      {
                        ...target,
                        id: `${target.id}-dup-${Date.now().toString(36).slice(-4)}`,
                        position: { x: target.position.x + 50, y: target.position.y + 50 },
                        selected: false,
                      },
                    ]);
                  }
                  setContextMenu(null);
                }}
                className="block w-full rounded px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Duplicate Node
              </button>
              <button
                onClick={() => {
                  pushHistorySnapshot();
                  setNodes((nds) => nds.filter((n) => n.id !== contextMenu.nodeId));
                  setEdges((eds) =>
                    eds.filter(
                      (e) => e.source !== contextMenu.nodeId && e.target !== contextMenu.nodeId
                    )
                  );
                  setContextMenu(null);
                }}
                className="block w-full rounded px-3 py-1.5 text-left text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                Delete Node
              </button>
            </div>
          )}
        </div>

        {/* Right: Inspector / Validation / Layers */}
        <aside className="w-76 shrink-0 border-l border-slate-800 bg-[#0a101d] flex flex-col min-h-0">
          <div className="grid grid-cols-3 border-b border-slate-800 text-[11px] font-medium">
            {(["inspector", "validation", "layers"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setRightTab(tab)}
                className={`py-2.5 capitalize cursor-pointer border-b-2 transition ${
                  rightTab === tab
                    ? "border-indigo-500 text-white bg-slate-900/50"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {rightTab === "inspector" && (
              <>
                {selectedNode ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white uppercase tracking-wide">
                        Component Inspector
                      </span>
                      <button
                        onClick={() => {
                          pushHistorySnapshot();
                          setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id));
                          setSelectedNodeId(null);
                        }}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        title="Remove component"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Label</label>
                      <input
                        value={String(selectedNode.data?.label || "")}
                        onChange={(e) => updateSelectedNodeData({ label: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Layer</label>
                      <select
                        value={String(selectedNode.data?.layerId || "default")}
                        onChange={(e) => updateSelectedNodeData({ layerId: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                      >
                        {layers.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Description / Notes
                      </label>
                      <textarea
                        rows={2}
                        value={String(selectedNode.data?.description || "")}
                        onChange={(e) =>
                          updateSelectedNodeData({ description: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>

                    {/* Dynamic Technical Properties (Redis cacheStrategy, DB replication, etc.) */}
                    {selectedCompDef?.inspectorFields?.map((field) => {
                      const cfg = (selectedNode.data?.config || {}) as Record<string, unknown>;
                      const val = cfg[field.key];
                      return (
                        <div key={field.key}>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            {field.label}
                          </label>
                          {field.type === "select" ? (
                            <select
                              value={String(val ?? "")}
                              onChange={(e) =>
                                updateSelectedNodeConfig(field.key, e.target.value)
                              }
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                            >
                              {field.options?.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : field.type === "boolean" ? (
                            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(val)}
                                onChange={(e) =>
                                  updateSelectedNodeConfig(field.key, e.target.checked)
                                }
                              />
                              Enabled
                            </label>
                          ) : (
                            <input
                              type={field.type === "number" ? "number" : "text"}
                              value={String(val ?? "")}
                              onChange={(e) =>
                                updateSelectedNodeConfig(
                                  field.key,
                                  field.type === "number"
                                    ? Number(e.target.value)
                                    : e.target.value
                                )
                              }
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                            />
                          )}
                        </div>
                      );
                    })}

                    {/* UML Fields / Methods Editor for LLD */}
                    {selectedNode.type === "umlNode" && (
                      <div className="space-y-2 border-t border-slate-800 pt-3">
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            Attributes (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={
                              Array.isArray(
                                (selectedNode.data?.config as Record<string, unknown>)?.fields
                              )
                                ? (
                                    (selectedNode.data?.config as Record<string, unknown>)
                                      .fields as string[]
                                  ).join("\n")
                                : ""
                            }
                            onChange={(e) =>
                              updateSelectedNodeConfig(
                                "fields",
                                e.target.value.split("\n")
                              )
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            Methods (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={
                              Array.isArray(
                                (selectedNode.data?.config as Record<string, unknown>)?.methods
                              )
                                ? (
                                    (selectedNode.data?.config as Record<string, unknown>)
                                      .methods as string[]
                                  ).join("\n")
                                : ""
                            }
                            onChange={(e) =>
                              updateSelectedNodeConfig(
                                "methods",
                                e.target.value.split("\n")
                              )
                            }
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] text-white"
                          />
                        </div>
                      </div>
                    )}

                    {selectedCompDef && (
                      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-[11px] text-slate-400 space-y-1">
                        <div className="font-semibold text-slate-200">
                          Engineering Guidance
                        </div>
                        <p>{selectedCompDef.documentation}</p>
                      </div>
                    )}
                  </div>
                ) : selectedEdge ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white uppercase">
                        Connection Edge
                      </span>
                      <button
                        onClick={() => {
                          pushHistorySnapshot();
                          setEdges((eds) => eds.filter((e) => e.id !== selectedEdge.id));
                          setSelectedEdgeId(null);
                        }}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Protocol / Relationship Label
                      </label>
                      <input
                        value={String(selectedEdge.label || "")}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEdges((eds) =>
                            eds.map((ed) =>
                              ed.id === selectedEdge.id ? { ...ed, label: val } : ed
                            )
                          );
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(mode === "LLD"
                        ? ["Inheritance", "Implements", "Composition", "Aggregation", "Association"]
                        : ["HTTPS", "gRPC", "SQL", "RESP", "Kafka", "WebSocket"]
                      ).map((preset) => (
                        <button
                          key={preset}
                          onClick={() =>
                            setEdges((eds) =>
                              eds.map((ed) =>
                                ed.id === selectedEdge.id ? { ...ed, label: preset } : ed
                              )
                            )
                          }
                          className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-300 hover:border-indigo-500 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 space-y-3">
                    <p>
                      Select any node or edge on the canvas to configure technical
                      properties, replication, caching policies, or protocols.
                    </p>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-2 border-t border-slate-800">
                      <input
                        type="checkbox"
                        checked={isPublic}
                        onChange={(e) => {
                          setIsPublic(e.target.checked);
                          setSaveState("unsaved");
                        }}
                      />
                      Share publicly in Community Gallery
                    </label>
                  </div>
                )}
              </>
            )}

            {rightTab === "validation" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Deterministic Diagnostics
                  </span>
                  <Button size="sm" variant="ghost" onClick={runValidation}>
                    Re-run
                  </Button>
                </div>
                {validation ? (
                  <>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-white font-mono">
                          {validation.score}/100
                        </span>
                        <Badge
                          variant={
                            validation.status === "HEALTHY"
                              ? "success"
                              : validation.status === "NEEDS_IMPROVEMENT"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {validation.status}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        {validation.summary}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {validation.findings.map((f) => (
                        <div
                          key={f.id}
                          onClick={() => f.nodeId && setSelectedNodeId(f.nodeId)}
                          className={`rounded-lg border p-2.5 text-xs cursor-pointer ${
                            f.severity === "error"
                              ? "border-rose-500/40 bg-rose-950/20"
                              : f.severity === "warning"
                              ? "border-amber-500/40 bg-amber-950/20"
                              : "border-sky-500/30 bg-sky-950/15"
                          }`}
                        >
                          <div className="font-semibold text-slate-100">{f.title}</div>
                          <p className="mt-0.5 text-[11px] text-slate-300">{f.message}</p>
                          <p className="mt-1 text-[11px] text-indigo-300">
                            Fix: {f.recommendation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Add components and click Validate to inspect reliability and scalability checks.
                  </p>
                )}
              </div>
            )}

            {rightTab === "layers" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-indigo-400" />
                    Architecture Layers
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      const id = `layer-${Date.now().toString(36).slice(-4)}`;
                      setLayers((ls) => [
                        ...ls,
                        { id, name: `Layer ${ls.length + 1}`, visible: true },
                      ]);
                      setActiveLayerId(id);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="space-y-1.5">
                  {layers.map((l) => (
                    <div
                      key={l.id}
                      onClick={() => setActiveLayerId(l.id)}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${
                        activeLayerId === l.id
                          ? "border-indigo-500/50 bg-indigo-500/10 text-white"
                          : "border-slate-800 bg-slate-900/50 text-slate-300"
                      }`}
                    >
                      <span className="truncate">{l.name}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLayers((ls) =>
                            ls.map((x) =>
                              x.id === l.id ? { ...x, visible: !x.visible } : x
                            )
                          );
                        }}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        {l.visible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* AI / Deterministic Architecture Review Modal */}
      {reviewOpen && aiReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <Card className="w-full max-w-3xl max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="purple">{aiReview.providerMode}</Badge>
                  <span className="text-xs text-slate-400">{aiReview.modelUsed}</span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-white">
                  Architecture Review Report ({aiReview.score}/100)
                </h3>
              </div>
              <button
                onClick={() => setReviewOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 bg-slate-900/70 rounded-lg p-3 border border-slate-800">
              {aiReview.overallAssessment}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                { title: "Strengths", items: aiReview.strengths, color: "text-emerald-300" },
                { title: "Weaknesses", items: aiReview.weaknesses, color: "text-rose-300" },
                { title: "Scalability Concerns", items: aiReview.scalabilityConcerns, color: "text-amber-300" },
                { title: "Availability Concerns", items: aiReview.availabilityConcerns, color: "text-amber-300" },
                { title: "Consistency & Security", items: [...aiReview.consistencyConcerns, ...aiReview.securityConcerns], color: "text-sky-300" },
                { title: "Recommended Improvements", items: aiReview.recommendedImprovements, color: "text-indigo-300" },
                { title: "Cost Optimization", items: aiReview.costOptimization, color: "text-cyan-300" },
                { title: "Interview Follow-Up Questions", items: aiReview.followUpQuestions, color: "text-purple-300" },
              ].map((sec) => (
                <div key={sec.title} className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                  <h4 className={`font-semibold mb-1.5 ${sec.color}`}>{sec.title}</h4>
                  <ul className="space-y-1 text-slate-300 list-disc pl-4">
                    {(sec.items || []).map((it, idx) => (
                      <li key={idx}>{it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Version History Modal */}
      {versionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <Card className="w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <History className="h-4 w-4 text-indigo-400" />
                Architecture Version History
              </h3>
              <button onClick={() => setVersionsOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {versions.length === 0 ? (
                <p className="text-xs text-slate-400">No snapshots saved yet.</p>
              ) : (
                versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        v{v.versionNumber} — {v.label}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {new Date(v.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => restoreVersion(v.id)}>
                      Restore
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
