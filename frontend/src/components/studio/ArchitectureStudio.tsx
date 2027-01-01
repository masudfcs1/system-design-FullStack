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
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Calculator,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  Command,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCode2,
  Grid,
  Hand,
  History,
  Keyboard,
  Layers,
  LayoutGrid,
  Magnet,
  Maximize2,
  Moon,
  MousePointer2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  Redo2,
  Save,
  Search,
  Sparkles,
  Square,
  SquareDashed,
  StickyNote,
  Sun,
  Trash2,
  Undo2,
  Upload,
  Workflow,
  X,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import {
  AIReviewReport,
  ComponentDefinition,
  ValidationReport,
} from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { useThemeStore } from "@/store/theme";
import { useToastStore } from "@/store/toast";
import { ComponentIcon, STUDIO_NODE_TYPES } from "./node-types";
import {
  LOAD_PROFILES,
  LoadProfileId,
  runStudioSimulation,
  StudioRunResult,
} from "./simulation-engine";
import {
  alignSelectedNodes,
  autoLayoutGraph,
  distributeSelectedNodes,
} from "./layout-utils";
import { STUDIO_TEMPLATES } from "./templates";
import {
  CapacityInput,
  DEFAULT_CAPACITY_INPUT,
  estimateSystemCapacity,
} from "./capacity-estimator";
import {
  generateMarkdownDesignDoc,
  generateMermaidDiagram,
} from "./mermaid-export";
import {
  generateCodeFromUml,
  UML_CODE_LANGUAGES,
  UmlCodeLanguage,
} from "./uml-codegen";
import { FALLBACK_COMPONENTS, validateLocally } from "./fallback-catalog";
import { RunConsole } from "./RunConsole";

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
  fillHeight?: boolean;
  onSaved?: (archId: string) => void;
  onSubmitSolution?: (nodes: Node[], edges: Edge[]) => Promise<void>;
  submitLabel?: string;
}

const DEFAULT_LAYERS: LayerItem[] = [
  { id: "default", name: "Core Architecture", visible: true },
  { id: "data", name: "Data & Persistence", visible: true },
  { id: "observability", name: "Observability & Edge", visible: true },
];

function shouldIncludeInExport(domNode: HTMLElement): boolean {
  if (!(domNode instanceof HTMLElement)) return true;
  const cls = domNode.classList;
  if (!cls) return true;
  if (
    cls.contains("react-flow__controls") ||
    cls.contains("react-flow__minimap") ||
    cls.contains("studio-floating-ui")
  ) {
    return false;
  }
  return true;
}

export function ArchitectureStudio({
  mode = "HLD",
  architectureId: propArchId = null,
  initialTitle = "Untitled Architecture",
  initialNodes = [],
  initialEdges = [],
  initialLayers = DEFAULT_LAYERS,
  problemContext = "",
  compact = false,
  fillHeight = false,
  onSaved,
  onSubmitSolution,
  submitLabel = "Submit Solution",
}: ArchitectureStudioProps) {
  const user = useAuthStore((s) => s.user);
  const { theme, toggleTheme } = useThemeStore();
  const pushToast = useToastStore((s) => s.push);

  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);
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

  // Professional Studio Tool State
  const [toolMode, setToolMode] = useState<"select" | "pan">("select");
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [gridStyle, setGridStyle] = useState<"dots" | "lines" | "none">("dots");
  const [layoutDir, setLayoutDir] = useState<"LR" | "TB">("LR");
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");

  // Back-of-the-Envelope Capacity Sizing State
  const [capacityInput, setCapacityInput] = useState<CapacityInput>(
    DEFAULT_CAPACITY_INPUT
  );
  const capacityEstimate = useMemo(
    () => estimateSystemCapacity(capacityInput),
    [capacityInput]
  );

  // Live Run Simulation State
  const [isRunning, setIsRunning] = useState(false);
  const [loadProfile, setLoadProfile] = useState<LoadProfileId>("normal");
  const [customRps, setCustomRps] = useState<number | undefined>(undefined);
  const [runResult, setRunResult] = useState<StudioRunResult | null>(null);
  const [consoleOpen, setConsoleOpen] = useState(false);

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
  const [rightTab, setRightTab] = useState<
    "inspector" | "validation" | "sizing" | "code" | "layers"
  >("inspector");
  const [codeLang, setCodeLang] = useState<UmlCodeLanguage>("typescript");
  const [submitting, setSubmitting] = useState(false);

  const generatedUmlCode = useMemo(
    () => (mode === "LLD" ? generateCodeFromUml(nodes, edges, codeLang) : ""),
    [mode, nodes, edges, codeLang]
  );

  const isDark = theme === "dark";

  // Sync props when switching architectures or problems
  useEffect(() => {
    setArchId(propArchId);
    setTitle(initialTitle);
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSaveState("idle");
    setIsRunning(false);
    setRunResult(null);
    setConsoleOpen(false);
    if (mode === "LLD" && rightTab === "sizing") {
      setRightTab("code");
    } else if (mode === "HLD" && rightTab === "code") {
      setRightTab("inspector");
    }
  }, [propArchId, initialTitle, initialNodes, initialEdges, mode, rightTab, setNodes, setEdges]);

  // Load component library from Go API with seamless offline fallback
  const { data: apiComponents } = useQuery({
    queryKey: ["studio-components", mode],
    queryFn: () =>
      apiFetch<ComponentDefinition[]>(`/studio/components?kind=${mode}`),
    retry: 1,
  });

  const components = useMemo(() => {
    const fallbacks = FALLBACK_COMPONENTS.filter((c) => c.kind === mode);
    if (apiComponents && apiComponents.length > 0) {
      if (mode === "LLD") {
        const existingIds = new Set(apiComponents.map((c) => c.id));
        const extras = fallbacks.filter((c) => !existingIds.has(c.id));
        return [...apiComponents, ...extras];
      }
      return apiComponents;
    }
    return fallbacks;
  }, [apiComponents, mode]);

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

  const modeTemplates = useMemo(
    () => STUDIO_TEMPLATES.filter((t) => t.mode === mode),
    [mode]
  );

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
      position: { x: n.position.x + 48, y: n.position.y + 48 },
    }));
    setNodes((nds) => [...nds.map((x) => ({ ...x, selected: false })), ...cloned]);
  }, [clipboard, pushHistorySnapshot, setNodes]);

  const applyValidationBadges = useCallback(
    (report: ValidationReport) => {
      setValidation(report);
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
    },
    [setNodes]
  );

  // Deterministic live validation against Go backend with offline local fallback
  const runValidation = useCallback(async () => {
    try {
      const report = await apiFetch<ValidationReport>("/studio/validate", {
        method: "POST",
        body: JSON.stringify({ kind: mode, nodes, edges }),
      });
      applyValidationBadges(report);
      return report;
    } catch {
      const fallbackReport = validateLocally(mode, nodes, edges);
      applyValidationBadges(fallbackReport);
      return fallbackReport;
    }
  }, [mode, nodes, edges, applyValidationBadges]);

  // Execute live architecture Run simulation + validation
  const executeRun = useCallback(
    (profileOverride?: LoadProfileId, customRpsOverride?: number | null) => {
      const activeProfile = profileOverride ?? loadProfile;
      const effectiveCustom =
        customRpsOverride === null
          ? undefined
          : customRpsOverride !== undefined
          ? customRpsOverride
          : customRps;
      const result = runStudioSimulation(
        mode,
        nodes,
        edges,
        activeProfile,
        effectiveCustom
      );
      setRunResult(result);
      setIsRunning(true);
      setConsoleOpen(true);
      void runValidation();
    },
    [mode, nodes, edges, loadProfile, customRps, runValidation]
  );

  const stopRun = useCallback(() => {
    setIsRunning(false);
  }, []);

  // Live re-evaluate while Run mode is active if topology/config/profile/customRps changes
  useEffect(() => {
    if (!isRunning) return;
    const t = setTimeout(() => {
      const next = runStudioSimulation(mode, nodes, edges, loadProfile, customRps);
      setRunResult(next);
    }, 180);
    return () => clearTimeout(t);
  }, [isRunning, mode, nodes, edges, loadProfile, customRps]);

  // Auto-validation debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (nodes.length > 0) {
        void runValidation();
      } else {
        setValidation(null);
      }
    }, 700);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes.length, edges.length, mode]);

  // Focus command input when palette opens
  useEffect(() => {
    if (commandOpen) {
      setTimeout(() => cmdInputRef.current?.focus(), 20);
    }
  }, [commandOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === "k") {
        e.preventDefault();
        setCommandQuery("");
        setCommandOpen((v) => !v);
        return;
      }

      const target = e.target as HTMLElement;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT"
      ) {
        if (e.key === "Escape") {
          setCommandOpen(false);
        }
        return;
      }

      if (mod && key === "enter") {
        e.preventDefault();
        if (isRunning) stopRun();
        else executeRun();
      } else if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (mod && key === "y") {
        e.preventDefault();
        handleRedo();
      } else if (mod && key === "c") {
        e.preventDefault();
        handleCopy();
      } else if (mod && key === "v") {
        e.preventDefault();
        handlePaste();
      } else if (mod && e.key === "\\") {
        e.preventDefault();
        const bothOpen = leftOpen || rightOpen;
        setLeftOpen(!bothOpen);
        setRightOpen(!bothOpen);
      } else if (!mod && e.key === "/") {
        e.preventDefault();
        setCommandQuery("");
        setCommandOpen(true);
      } else if (!mod && key === "v") {
        setToolMode("select");
      } else if (!mod && key === "h") {
        setToolMode("pan");
      } else if (!mod && e.key === "?") {
        setShortcutsOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
        setTemplatesOpen(false);
        setShortcutsOpen(false);
        setContextMenu(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleCopy,
    handlePaste,
    isRunning,
    executeRun,
    stopRun,
    leftOpen,
    rightOpen,
  ]);

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      pushHistorySnapshot();
      const defaultLabel = mode === "LLD" ? "Association" : "HTTPS";
      const strokeColor = isDark ? "#60a5fa" : "#2563eb";
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            animated: mode === "HLD",
            label: defaultLabel,
            markerEnd: { type: MarkerType.ArrowClosed, color: strokeColor },
            style: { stroke: strokeColor, strokeWidth: 1.75 },
          },
          eds
        )
      );
    },
    [mode, isDark, pushHistorySnapshot, setEdges]
  );

  const addComponentAt = useCallback(
    (comp: ComponentDefinition, pos?: { x: number; y: number }) => {
      pushHistorySnapshot();
      const id = `${comp.id}-${Date.now().toString(36).slice(-5)}`;
      const position = pos || {
        x: 144 + (nodes.length % 4) * 208,
        y: 112 + Math.floor(nodes.length / 4) * 128,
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

  const deleteNodeAndConnectedEdges = useCallback(
    (nodeId: string) => {
      pushHistorySnapshot();
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));
      setEdges((eds) =>
        eds.filter((e) => e.source !== nodeId && e.target !== nodeId)
      );
      if (selectedNodeId === nodeId) setSelectedNodeId(null);
    },
    [pushHistorySnapshot, setNodes, setEdges, selectedNodeId]
  );

  const handleClearCanvas = useCallback(() => {
    if (nodes.length === 0 && edges.length === 0) return;
    pushHistorySnapshot();
    setNodes([]);
    setEdges([]);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setIsRunning(false);
    setRunResult(null);
    pushToast({
      title: "Canvas cleared",
      description: "Press ⌘Z / Ctrl+Z at any time to restore.",
      variant: "info",
    });
  }, [nodes.length, edges.length, pushHistorySnapshot, setNodes, setEdges, pushToast]);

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
          description: "Document consistency, TTL, or failover choice here.",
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
        position: { x: 96, y: 96 },
        style: { width: 420, height: 260, zIndex: -1 },
        data: { label: "Private VPC / Bounded Context", layerId: activeLayerId },
      },
      ...nds,
    ]);
    setSelectedNodeId(id);
  };

  const handleAutoLayout = useCallback(() => {
    if (nodes.length === 0) return;
    pushHistorySnapshot();
    const nextDir = layoutDir;
    const arranged = autoLayoutGraph(nodes, edges, nextDir);
    setNodes(arranged);
    setLayoutDir(nextDir === "LR" ? "TB" : "LR");
    setTimeout(() => {
      rfInstance?.fitView({ padding: 0.2, duration: 320 });
    }, 40);
    pushToast({
      title: `Auto-arranged (${nextDir === "LR" ? "Left → Right" : "Top → Bottom"})`,
      variant: "info",
    });
  }, [nodes, edges, layoutDir, pushHistorySnapshot, setNodes, rfInstance, pushToast]);

  const handleApplyTemplate = (tplId: string) => {
    const tpl = STUDIO_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    pushHistorySnapshot();
    setTitle(tpl.name);
    setNodes(tpl.nodes);
    setEdges(tpl.edges);
    setTemplatesOpen(false);
    setCommandOpen(false);
    setIsRunning(false);
    setRunResult(null);
    setTimeout(() => {
      rfInstance?.fitView({ padding: 0.2, duration: 320 });
    }, 60);
    pushToast({ title: `Loaded template: ${tpl.name}`, variant: "success" });
  };

  const focusNodeOnCanvas = useCallback(
    (nodeId: string) => {
      const target = nodes.find((n) => n.id === nodeId);
      if (!target) return;
      setSelectedNodeId(nodeId);
      setSelectedEdgeId(null);
      setRightOpen(true);
      setRightTab("inspector");
      rfInstance?.setCenter(target.position.x + 90, target.position.y + 40, {
        zoom: 1.15,
        duration: 350,
      });
    },
    [nodes, rfInstance]
  );

  const copyMermaidToClipboard = useCallback(async () => {
    const code = generateMermaidDiagram(mode, nodes, edges);
    try {
      await navigator.clipboard.writeText(code);
      pushToast({
        title: "Copied Mermaid diagram to clipboard",
        description: "Paste directly into GitHub Markdown, Notion, or docs.",
        variant: "success",
      });
    } catch {
      pushToast({ title: "Could not access clipboard", variant: "error" });
    }
  }, [mode, nodes, edges, pushToast]);

  const saveArchitecture = useCallback(
    async (saveVersion = false, versionLabel = "") => {
      if (!user) {
        pushToast({
          title: "Sign in to save blueprints",
          description: "Your diagram can still be exported as PNG/SVG/PDF/JSON/Mermaid.",
          variant: "warning",
        });
        return;
      }
      setSaveState("saving");
      try {
        const cleanNodes = nodes.map((n) => {
          const restData = { ...(n.data as Record<string, unknown>) };
          delete restData.simMetric;
          return { ...n, data: restData };
        });
        const payload = {
          title,
          kind: mode,
          isPublic,
          nodes: cleanNodes,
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

  const exportDiagram = async (fmt: "png" | "svg" | "pdf" | "json" | "md") => {
    const slugName = title.toLowerCase().replace(/\s+/g, "-") || "architecture";

    if (fmt === "json") {
      const blob = new Blob(
        [JSON.stringify({ title, kind: mode, layers, nodes, edges }, null, 2)],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slugName}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    if (fmt === "md") {
      const md = generateMarkdownDesignDoc(
        title,
        mode,
        nodes,
        edges,
        validation?.score
      );
      const blob = new Blob([md], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slugName}.md`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast({ title: "Exported Markdown Design Doc", variant: "success" });
      return;
    }

    const el = canvasWrapperRef.current;
    if (!el) return;
    const exportBg = isDark ? "#09090b" : "#fafafa";
    try {
      if (fmt === "svg") {
        const dataUrl = await toSvg(el, {
          backgroundColor: exportBg,
          filter: shouldIncludeInExport,
        });
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `${slugName}.svg`;
        a.click();
      } else {
        const dataUrl = await toPng(el, {
          backgroundColor: exportBg,
          pixelRatio: 2,
          filter: shouldIncludeInExport,
        });
        if (fmt === "png") {
          const a = document.createElement("a");
          a.href = dataUrl;
          a.download = `${slugName}.png`;
          a.click();
        } else {
          const pdf = new jsPDF({
            orientation: "landscape",
            unit: "px",
            format: [1200, 720],
          });
          pdf.addImage(dataUrl, "PNG", 20, 20, 1160, 680);
          pdf.save(`${slugName}.pdf`);
        }
      }
      pushToast({ title: `Exported clean ${fmt.toUpperCase()}`, variant: "success" });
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
  const selectedCount = useMemo(
    () => nodes.filter((n) => n.selected).length,
    [nodes]
  );
  const selectedCompDef = selectedNode
    ? componentMap.get(String(selectedNode.data?.componentType || ""))
    : undefined;

  const visibleLayerSet = useMemo(
    () => new Set(layers.filter((l) => l.visible).map((l) => l.id)),
    [layers]
  );

  const displayNodes: Node[] = useMemo(
    () =>
      nodes.map((n) => {
        const lid = String(n.data?.layerId || "default");
        const hidden = !visibleLayerSet.has(lid) && visibleLayerSet.size > 0;
        const simMetric = isRunning ? runResult?.nodeMetrics[n.id] : undefined;
        return {
          ...n,
          hidden,
          data: {
            ...n.data,
            simMetric,
          },
        };
      }),
    [nodes, visibleLayerSet, isRunning, runResult]
  );

  const displayEdges: Edge[] = useMemo(() => {
    const baseStroke = isDark ? "#52525b" : "#a1a1aa";
    return edges.map((e) => {
      if (!isRunning || !runResult) {
        return {
          ...e,
          style: {
            ...e.style,
            stroke: (e.style?.stroke as string) || baseStroke,
            strokeWidth: (e.style?.strokeWidth as number) || 1.75,
          },
        };
      }
      const em = runResult.edgeMetrics[e.id];
      const stroke =
        !em || !em.active
          ? isDark
            ? "#3f3f46"
            : "#d4d4d8"
          : em.health === "critical"
          ? "#e11d48"
          : em.health === "degraded"
          ? "#d97706"
          : "#10b981";
      return {
        ...e,
        animated: Boolean(em?.active),
        style: {
          ...e.style,
          stroke,
          strokeWidth: em?.active ? (em.health === "critical" ? 2.5 : 2.1) : 1.25,
          strokeDasharray: !em?.active ? "4 4" : undefined,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: stroke },
      };
    });
  }, [edges, isRunning, runResult, isDark]);

  const commandResults = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    const matchingComps = components
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
      )
      .slice(0, 8);
    const matchingTpls = modeTemplates.filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
    return { matchingComps, matchingTpls };
  }, [commandQuery, components, modeTemplates]);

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

  const rightTabs = useMemo(
    () =>
      mode === "HLD"
        ? ([
            { id: "inspector", label: "Inspector" },
            { id: "validation", label: "Rules" },
            { id: "sizing", label: "Sizing" },
            { id: "layers", label: "Layers" },
          ] as const)
        : ([
            { id: "inspector", label: "Inspector" },
            { id: "validation", label: "Rules" },
            { id: "code", label: "Code" },
            { id: "layers", label: "Layers" },
          ] as const),
    [mode]
  );

  const iconBtnCls =
    "inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer";
  const activeIconBtnCls =
    "inline-flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 transition-colors cursor-pointer";
  const subtleBtnCls =
    "inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer";

  return (
    <div
      className={`flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#fafafa] dark:bg-[#09090b] overflow-hidden shadow-xs ${
        fillHeight ? "h-full" : compact ? "h-[700px]" : "h-[calc(100vh-4.5rem)]"
      }`}
    >
      {/* ================= TOP STUDIO TOOLBAR ================= */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3 py-2">
        {/* Left: Mode badge + Editable Title + Quick Add ⌘K */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            className={iconBtnCls}
            title={leftOpen ? "Hide component palette" : "Show component palette"}
          >
            {leftOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <span className="rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:text-zinc-200">
            {mode}
          </span>

          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaveState("unsaved");
            }}
            className="bg-transparent text-sm font-semibold text-zinc-950 dark:text-white border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 focus:border-blue-500 rounded-md px-2 py-1 focus:outline-none w-36 sm:w-52 truncate"
          />

          <button
            type="button"
            onClick={() => {
              setCommandQuery("");
              setCommandOpen(true);
            }}
            title="Quick Add & Actions (⌘K or /)"
            className="hidden md:inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
          >
            <Command className="h-3 w-3" />
            <span>Quick Add</span>
            <kbd className="font-mono text-[10px] text-zinc-400">⌘K</kbd>
          </button>

          <span className="hidden 2xl:inline text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
            {saveState === "saving"
              ? "Saving..."
              : saveState === "saved"
              ? "Saved"
              : saveState === "unsaved"
              ? "Modified"
              : "Ready"}
          </span>
        </div>

        {/* Center/Right: Professional Tools + Prominent Run Controls */}
        <div className="flex flex-wrap items-center gap-1">
          {/* Select / Pan Tool Toggle */}
          <div className="inline-flex items-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => setToolMode("select")}
              title="Select & Marquee (V)"
              className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors cursor-pointer ${
                toolMode === "select"
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <MousePointer2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setToolMode("pan")}
              title="Pan Canvas (H)"
              className={`inline-flex h-7 w-7 items-center justify-center rounded transition-colors cursor-pointer ${
                toolMode === "pan"
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            className={iconBtnCls}
            onClick={handleUndo}
            disabled={!history.length}
            title="Undo (⌘Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={handleRedo}
            disabled={!redoStack.length}
            title="Redo (⌘⇧Z)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={handleCopy}
            title="Copy selected (⌘C)"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
          </button>

          <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          {/* Canvas Helpers: Auto-Layout, Note, Group, Snap, Grid, Fit, Clear */}
          <button
            type="button"
            className={iconBtnCls}
            onClick={handleAutoLayout}
            title={`Auto-Layout (${layoutDir === "LR" ? "Left → Right" : "Top → Bottom"})`}
          >
            <Workflow className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={addAnnotation}
            title="Add Architecture Note"
          >
            <StickyNote className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={addGroupBox}
            title="Add VPC / Bounded Context Group"
          >
            <SquareDashed className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={snapToGrid ? activeIconBtnCls : iconBtnCls}
            onClick={() => setSnapToGrid((v) => !v)}
            title={snapToGrid ? "Snap-to-Grid: ON" : "Snap-to-Grid: OFF"}
          >
            <Magnet className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={() =>
              setGridStyle((s) =>
                s === "dots" ? "lines" : s === "lines" ? "none" : "dots"
              )
            }
            title={`Canvas Grid: ${gridStyle}`}
          >
            <Grid className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={() => rfInstance?.fitView({ padding: 0.2, duration: 300 })}
            title="Fit View"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={iconBtnCls}
            onClick={handleClearCanvas}
            disabled={nodes.length === 0 && edges.length === 0}
            title="Clear Canvas (Undoable)"
          >
            <Eraser className="h-3.5 w-3.5" />
          </button>

          {/* Templates Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setTemplatesOpen((v) => !v)}
              className={subtleBtnCls}
              title="Load Architecture Starter Template"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Templates</span>
            </button>
            {templatesOpen && (
              <div className="absolute right-0 mt-1.5 z-50 w-72 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-2 shadow-xl space-y-1">
                <div className="flex items-center justify-between px-2 py-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    {mode} Starter Templates
                  </span>
                  <button
                    type="button"
                    onClick={() => setTemplatesOpen(false)}
                    className="text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {modeTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl.id)}
                    className="w-full text-left rounded-lg p-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {tpl.name}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {tpl.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                      {tpl.description}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          {/* ================= PRIMARY RUN BUTTON + LOAD PROFILE ================= */}
          <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-700/80 overflow-hidden shadow-2xs">
            {mode === "HLD" && (
              <select
                value={loadProfile}
                onChange={(e) => {
                  const next = e.target.value as LoadProfileId;
                  setLoadProfile(next);
                  setCustomRps(undefined);
                  if (isRunning) executeRun(next, null);
                }}
                aria-label="Simulation load profile"
                className="h-8 bg-zinc-50 dark:bg-zinc-900 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 border-r border-zinc-200 dark:border-zinc-700/80 focus:outline-none cursor-pointer"
              >
                {LOAD_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {customRps && p.id === loadProfile
                      ? `Custom (${customRps.toLocaleString()})`
                      : p.shortLabel}
                  </option>
                ))}
              </select>
            )}

            {isRunning ? (
              <button
                type="button"
                onClick={stopRun}
                title="Stop Simulation (⌘Enter)"
                className="inline-flex h-8 items-center gap-1.5 bg-rose-600 hover:bg-rose-500 px-3 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Square className="h-3 w-3 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => executeRun()}
                title="Run Architecture Simulation & Validation (⌘Enter)"
                className="inline-flex h-8 items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 px-3.5 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                Run
              </button>
            )}
          </div>

          <button
            type="button"
            className={subtleBtnCls}
            onClick={runAIReview}
            title="AI / Deterministic Deep Review"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            <span className="hidden lg:inline">Review</span>
          </button>

          <button
            type="button"
            className={subtleBtnCls}
            onClick={() => saveArchitecture(true)}
            title="Save Snapshot"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Save</span>
          </button>

          <button
            type="button"
            className={iconBtnCls}
            onClick={loadVersions}
            title="Version History"
          >
            <History className="h-3.5 w-3.5" />
          </button>

          {/* Export / Import Menu */}
          <div className="relative group">
            <button type="button" className={iconBtnCls} title="Export / Import">
              <Download className="h-3.5 w-3.5" />
            </button>
            <div className="hidden group-hover:block absolute right-0 top-full pt-1 z-50">
              <div className="w-44 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-1 shadow-xl">
                {(["png", "svg", "pdf", "json"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => exportDiagram(fmt)}
                    className="block w-full rounded px-2.5 py-1.5 text-left text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 uppercase cursor-pointer"
                  >
                    Export {fmt}
                  </button>
                ))}
                <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
                <button
                  type="button"
                  onClick={copyMermaidToClipboard}
                  className="flex w-full items-center gap-1.5 rounded px-2.5 py-1.5 text-left text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  Copy Mermaid
                </button>
                <button
                  type="button"
                  onClick={() => exportDiagram("md")}
                  className="flex w-full items-center gap-1.5 rounded px-2.5 py-1.5 text-left text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Design Doc (.md)
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center gap-1.5 rounded px-2.5 py-1.5 text-left text-xs text-blue-600 dark:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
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

          <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          {/* In-Studio Day / Dark Mode Toggle + Shortcuts + Right Panel Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className={iconBtnCls}
            title={isDark ? "Switch Studio to Day mode" : "Switch Studio to Dark mode"}
            aria-label={isDark ? "Switch to Day mode" : "Switch to Dark mode"}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className={iconBtnCls}
            title="Keyboard Shortcuts (?)"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            className={iconBtnCls}
            title={rightOpen ? "Hide Inspector" : "Show Inspector"}
          >
            {rightOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>

          {onSubmitSolution && (
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                try {
                  await onSubmitSolution(nodes, edges);
                } finally {
                  setSubmitting(false);
                }
              }}
              className="ml-1 inline-flex h-8 items-center rounded-md bg-zinc-950 dark:bg-zinc-100 px-3 text-xs font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Evaluating..." : submitLabel}
            </button>
          )}
        </div>
      </div>

      {/* ================= MAIN 3-PANE WORKSPACE ================= */}
      <div className="flex-1 flex min-h-0">
        {/* Left: Searchable Component Library */}
        {leftOpen && (
          <aside className="w-64 shrink-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex flex-col min-h-0">
            <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 space-y-2.5">
              <div className="relative">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search components..."
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-8 pr-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                      categoryFilter === cat
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                        : "bg-zinc-100 text-zinc-600 hover:text-zinc-950 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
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
                  className="flex items-center gap-2.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/50 p-2 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800/70 transition cursor-grab active:cursor-grabbing"
                >
                  <div
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-black/[0.05] dark:border-white/[0.06]"
                    style={{ backgroundColor: `${c.color}18`, color: c.color }}
                  >
                    <ComponentIcon name={c.icon} className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {c.name}
                    </div>
                    <div className="truncate text-[10px] text-zinc-500">
                      {c.category}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Center: React Flow Canvas + Bottom Run Console */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div
            ref={canvasWrapperRef}
            className="relative flex-1 min-h-0 bg-[#fafafa] dark:bg-[#09090b]"
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
            onDrop={onDrop}
            onClick={() => {
              setContextMenu(null);
              setTemplatesOpen(false);
            }}
          >
            <ReactFlow
              nodes={displayNodes}
              edges={displayEdges}
              nodeTypes={STUDIO_NODE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onInit={(inst) => {
                setRfInstance(inst);
                setZoomPct(Math.round(inst.getZoom() * 100));
              }}
              onMoveEnd={(_, viewport) => {
                setZoomPct(Math.round(viewport.zoom * 100));
              }}
              onBeforeDelete={async () => {
                pushHistorySnapshot();
                return true;
              }}
              onNodesDelete={(deleted) => {
                if (deleted.some((n) => n.id === selectedNodeId)) {
                  setSelectedNodeId(null);
                }
              }}
              onEdgesDelete={(deleted) => {
                if (deleted.some((e) => e.id === selectedEdgeId)) {
                  setSelectedEdgeId(null);
                }
              }}
              onNodeClick={(_, n) => {
                setSelectedNodeId(n.id);
                setSelectedEdgeId(null);
                setRightOpen(true);
                if (rightTab !== "inspector") setRightTab("inspector");
              }}
              onEdgeClick={(_, e) => {
                setSelectedEdgeId(e.id);
                setSelectedNodeId(null);
                setRightOpen(true);
                if (rightTab !== "inspector") setRightTab("inspector");
              }}
              onNodeContextMenu={(ev, n) => {
                ev.preventDefault();
                setSelectedNodeId(n.id);
                setContextMenu({ x: ev.clientX, y: ev.clientY, nodeId: n.id });
              }}
              snapToGrid={snapToGrid}
              snapGrid={[16, 16]}
              panOnDrag={toolMode === "pan" ? true : [1, 2]}
              selectionOnDrag={toolMode === "select"}
              selectionMode={SelectionMode.Partial}
              fitView
              deleteKeyCode={["Backspace", "Delete"]}
            >
              {gridStyle !== "none" && (
                <Background
                  variant={
                    gridStyle === "dots"
                      ? BackgroundVariant.Dots
                      : BackgroundVariant.Lines
                  }
                  gap={gridStyle === "dots" ? 20 : 32}
                  size={gridStyle === "dots" ? 1.25 : 1}
                  color={isDark ? "#27272a" : "#d4d4d8"}
                />
              )}
              <Controls />
              <MiniMap
                zoomable
                pannable
                maskColor={
                  isDark ? "rgba(9, 9, 11, 0.72)" : "rgba(244, 244, 245, 0.72)"
                }
                nodeColor={(n) => {
                  const sim = (n.data as Record<string, unknown>)?.simMetric as
                    | { health?: string }
                    | undefined;
                  if (sim?.health === "critical") return "#e11d48";
                  if (sim?.health === "degraded") return "#f59e0b";
                  if (sim?.health === "healthy") return "#10b981";
                  return isDark ? "#3f3f46" : "#a1a1aa";
                }}
              />
            </ReactFlow>

            {/* Floating Validation, Zoom & Console Pills (excluded from PNG/SVG exports) */}
            <div className="studio-floating-ui absolute top-3 left-3 z-10 flex items-center gap-2">
              {validation && (
                <button
                  type="button"
                  onClick={() => {
                    setRightOpen(true);
                    setRightTab("validation");
                  }}
                  className="flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111114]/95 backdrop-blur px-3 py-1.5 text-xs shadow-sm hover:border-zinc-300 dark:hover:border-zinc-700 cursor-pointer"
                >
                  {validation.status === "HEALTHY" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  )}
                  <span className="font-mono font-semibold text-zinc-950 dark:text-white">
                    {validation.score}/100
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    · {validation.findings.length} insights
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => rfInstance?.fitView({ padding: 0.2, duration: 250 })}
                title="Reset / Fit Zoom"
                className="rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111114]/95 px-2.5 py-1.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400 shadow-sm hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                {zoomPct}%
              </button>

              {runResult && !consoleOpen && (
                <button
                  type="button"
                  onClick={() => setConsoleOpen(true)}
                  className="flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111114]/95 px-3 py-1.5 font-mono text-[11px] font-medium text-zinc-700 dark:text-zinc-200 shadow-sm hover:border-zinc-300 cursor-pointer"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      runResult.status === "HEALTHY"
                        ? "bg-emerald-500"
                        : runResult.status === "DEGRADED"
                        ? "bg-amber-500"
                        : "bg-rose-500"
                    }`}
                  />
                  Show Console
                </button>
              )}
            </div>

            {/* Multi-Select Alignment Floating Bar */}
            {selectedCount >= 2 && (
              <div className="studio-floating-ui absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111114]/95 backdrop-blur px-2 py-1 shadow-lg">
                <span className="px-2 font-mono text-[10px] font-medium text-zinc-500">
                  {selectedCount} selected
                </span>
                <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" />
                {[
                  { axis: "left" as const, icon: <AlignStartVertical className="h-3.5 w-3.5" />, title: "Align Left" },
                  { axis: "center-x" as const, icon: <AlignCenterVertical className="h-3.5 w-3.5" />, title: "Align Horizontal Center" },
                  { axis: "right" as const, icon: <AlignEndVertical className="h-3.5 w-3.5" />, title: "Align Right" },
                  { axis: "top" as const, icon: <AlignStartHorizontal className="h-3.5 w-3.5" />, title: "Align Top" },
                  { axis: "center-y" as const, icon: <AlignCenterHorizontal className="h-3.5 w-3.5" />, title: "Align Vertical Middle" },
                  { axis: "bottom" as const, icon: <AlignEndHorizontal className="h-3.5 w-3.5" />, title: "Align Bottom" },
                ].map((btn) => (
                  <button
                    key={btn.axis}
                    type="button"
                    title={btn.title}
                    onClick={() => {
                      pushHistorySnapshot();
                      setNodes((nds) => alignSelectedNodes(nds, btn.axis));
                    }}
                    className={iconBtnCls}
                  >
                    {btn.icon}
                  </button>
                ))}
                {selectedCount >= 3 && (
                  <>
                    <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" />
                    <button
                      type="button"
                      title="Distribute Horizontally"
                      onClick={() => {
                        pushHistorySnapshot();
                        setNodes((nds) => distributeSelectedNodes(nds, "horizontal"));
                      }}
                      className={iconBtnCls}
                    >
                      <AlignHorizontalSpaceAround className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Distribute Vertically"
                      onClick={() => {
                        pushHistorySnapshot();
                        setNodes((nds) => distributeSelectedNodes(nds, "vertical"));
                      }}
                      className={iconBtnCls}
                    >
                      <AlignVerticalSpaceAround className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Node Right-Click Context Menu */}
            {contextMenu && (
              <div
                style={{ top: contextMenu.y, left: contextMenu.x }}
                className="studio-floating-ui fixed z-50 w-44 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-1 shadow-xl"
              >
                <button
                  type="button"
                  onClick={() => {
                    const target = nodes.find((n) => n.id === contextMenu.nodeId);
                    if (target) {
                      pushHistorySnapshot();
                      setNodes((nds) => [
                        ...nds,
                        {
                          ...target,
                          id: `${target.id}-dup-${Date.now().toString(36).slice(-4)}`,
                          position: { x: target.position.x + 48, y: target.position.y + 48 },
                          selected: false,
                        },
                      ]);
                    }
                    setContextMenu(null);
                  }}
                  className="block w-full rounded px-3 py-1.5 text-left text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Duplicate Node
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteNodeAndConnectedEdges(contextMenu.nodeId);
                    setContextMenu(null);
                  }}
                  className="block w-full rounded px-3 py-1.5 text-left text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                >
                  Delete Node
                </button>
              </div>
            )}
          </div>

          {/* Collapsible Bottom Run Console */}
          {consoleOpen && runResult && (
            <RunConsole
              result={runResult}
              isRunning={isRunning}
              loadProfile={loadProfile}
              customRps={customRps}
              onChangeProfile={(p) => {
                setLoadProfile(p);
                executeRun(p, null);
              }}
              onChangeCustomRps={(rps) => {
                setCustomRps(rps);
                executeRun(loadProfile, rps ?? null);
              }}
              onRun={() => executeRun()}
              onStop={stopRun}
              onFocusNode={focusNodeOnCanvas}
              onClose={() => setConsoleOpen(false)}
            />
          )}
        </div>

        {/* Right: Inspector / Rules / Sizing / Layers */}
        {rightOpen && (
          <aside className="w-78 shrink-0 border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex flex-col min-h-0">
            <div
              className={`grid ${
                rightTabs.length === 4 ? "grid-cols-4" : "grid-cols-3"
              } border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-medium`}
            >
              {rightTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRightTab(tab.id)}
                  className={`py-2.5 cursor-pointer border-b-2 transition-colors ${
                    rightTab === tab.id
                      ? "border-blue-600 dark:border-blue-500 text-zinc-950 dark:text-white bg-zinc-50/70 dark:bg-zinc-900/50"
                      : "border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              {rightTab === "inspector" && (
                <>
                  {selectedNode ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                          Component Inspector
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteNodeAndConnectedEdges(selectedNode.id)}
                          className="text-rose-600 dark:text-rose-400 hover:opacity-80 cursor-pointer"
                          title="Remove component & connected edges"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                          Label
                        </label>
                        <input
                          value={String(selectedNode.data?.label || "")}
                          onChange={(e) => updateSelectedNodeData({ label: e.target.value })}
                          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                          Layer
                        </label>
                        <select
                          value={String(selectedNode.data?.layerId || "default")}
                          onChange={(e) => updateSelectedNodeData({ layerId: e.target.value })}
                          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                        >
                          {layers.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                          Notes
                        </label>
                        <textarea
                          rows={2}
                          value={String(selectedNode.data?.description || "")}
                          onChange={(e) =>
                            updateSelectedNodeData({ description: e.target.value })
                          }
                          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      {/* Dynamic Technical Properties */}
                      {selectedCompDef?.inspectorFields?.map((field) => {
                        const cfg = (selectedNode.data?.config || {}) as Record<string, unknown>;
                        const val = cfg[field.key];
                        return (
                          <div key={field.key}>
                            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                              {field.label}
                            </label>
                            {field.type === "select" ? (
                              <select
                                value={String(val ?? "")}
                                onChange={(e) =>
                                  updateSelectedNodeConfig(field.key, e.target.value)
                                }
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                              >
                                {field.options?.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : field.type === "boolean" ? (
                              <label className="flex items-center gap-2 text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer">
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
                                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                              />
                            )}
                          </div>
                        );
                      })}

                      {/* UML Fields / Methods Editor */}
                      {selectedNode.type === "umlNode" && (
                        <div className="space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-3">
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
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
                                updateSelectedNodeConfig("fields", e.target.value.split("\n"))
                              }
                              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono text-[11px] text-zinc-950 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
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
                                updateSelectedNodeConfig("methods", e.target.value.split("\n"))
                              }
                              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono text-[11px] text-zinc-950 dark:text-white"
                            />
                          </div>
                        </div>
                      )}

                      {selectedCompDef && (
                        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1">
                          <div className="font-semibold text-zinc-900 dark:text-zinc-200">
                            Engineering Guidance
                          </div>
                          <p>{selectedCompDef.documentation}</p>
                        </div>
                      )}
                    </div>
                  ) : selectedEdge ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                          Connection Edge
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            pushHistorySnapshot();
                            setEdges((eds) => eds.filter((e) => e.id !== selectedEdge.id));
                            setSelectedEdgeId(null);
                          }}
                          className="text-rose-600 dark:text-rose-400 hover:opacity-80 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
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
                          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                          Routing Style
                        </label>
                        <div className="grid grid-cols-3 gap-1">
                          {[
                            { id: "smoothstep", label: "Step" },
                            { id: "default", label: "Bezier" },
                            { id: "straight", label: "Straight" },
                          ].map((style) => (
                            <button
                              key={style.id}
                              type="button"
                              onClick={() =>
                                setEdges((eds) =>
                                  eds.map((ed) =>
                                    ed.id === selectedEdge.id
                                      ? { ...ed, type: style.id }
                                      : ed
                                  )
                                )
                              }
                              className={`rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                                (selectedEdge.type || "default") === style.id
                                  ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                                  : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                              }`}
                            >
                              {style.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedEdge.animated)}
                          onChange={(e) =>
                            setEdges((eds) =>
                              eds.map((ed) =>
                                ed.id === selectedEdge.id
                                  ? { ...ed, animated: e.target.checked }
                                  : ed
                              )
                            )
                          }
                        />
                        Animated signal flow
                      </label>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(mode === "LLD"
                          ? [
                              "Inheritance",
                              "Implements",
                              "Composition",
                              "Aggregation",
                              "Association",
                            ]
                          : ["HTTPS", "gRPC", "SQL", "RESP", "Kafka", "WebSocket"]
                        ).map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setEdges((eds) =>
                                eds.map((ed) =>
                                  ed.id === selectedEdge.id ? { ...ed, label: preset } : ed
                                )
                              )
                            }
                            className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-1 font-mono text-[10px] text-zinc-700 dark:text-zinc-300 hover:border-blue-500 cursor-pointer"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-4">
                      <p className="leading-relaxed">
                        Select any node or edge to configure properties, press{" "}
                        <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1 py-0.5 font-mono text-[10px]">
                          ⌘K
                        </kbd>{" "}
                        to quick-add components, or{" "}
                        <kbd className="rounded border border-zinc-300 dark:border-zinc-700 px-1 py-0.5 font-mono text-[10px]">
                          ⌘Enter
                        </kbd>{" "}
                        to run a live simulation.
                      </p>

                      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 space-y-1.5 font-mono text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Nodes</span>
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {nodes.length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Connections</span>
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {edges.length}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Zoom</span>
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {zoomPct}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Theme</span>
                          <span className="font-semibold capitalize text-zinc-900 dark:text-zinc-100">
                            {theme}
                          </span>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer pt-2 border-t border-zinc-200 dark:border-zinc-800">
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
                    <span className="font-mono text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                      Deterministic Rules
                    </span>
                    <button
                      type="button"
                      onClick={runValidation}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Re-run
                    </button>
                  </div>
                  {validation ? (
                    <>
                      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold text-zinc-950 dark:text-white font-mono">
                            {validation.score}/100
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              validation.status === "HEALTHY"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                                : validation.status === "NEEDS_IMPROVEMENT"
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                            }`}
                          >
                            {validation.status}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                          {validation.summary}
                        </p>
                      </div>

                      <div className="space-y-2">
                        {validation.findings.map((f) => (
                          <div
                            key={f.id}
                            onClick={() => f.nodeId && focusNodeOnCanvas(f.nodeId)}
                            className={`rounded-lg border p-2.5 text-xs cursor-pointer transition-colors ${
                              f.severity === "error"
                                ? "border-rose-200 bg-rose-50/70 dark:border-rose-500/35 dark:bg-rose-950/20"
                                : f.severity === "warning"
                                ? "border-amber-200 bg-amber-50/70 dark:border-amber-500/35 dark:bg-amber-950/20"
                                : "border-blue-200 bg-blue-50/60 dark:border-blue-500/30 dark:bg-blue-950/20"
                            }`}
                          >
                            <div className="font-semibold text-zinc-950 dark:text-zinc-100">
                              {f.title}
                            </div>
                            <p className="mt-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                              {f.message}
                            </p>
                            <p className="mt-1 text-[11px] font-medium text-blue-700 dark:text-blue-400">
                              Fix: {f.recommendation}
                            </p>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      Add components and click Run to inspect reliability and scalability rules.
                    </p>
                  )}
                </div>
              )}

              {rightTab === "sizing" && mode === "HLD" && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-1.5">
                    <Calculator className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    <span className="font-mono text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                      Capacity Estimator
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                        DAU
                      </label>
                      <input
                        type="number"
                        min={1000}
                        step={100000}
                        value={capacityInput.dau}
                        onChange={(e) =>
                          setCapacityInput((p) => ({
                            ...p,
                            dau: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                        Reqs / User / Day
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={capacityInput.requestsPerUserPerDay}
                        onChange={(e) =>
                          setCapacityInput((p) => ({
                            ...p,
                            requestsPerUserPerDay: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                        Read : Write Ratio
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={capacityInput.readToWriteRatio}
                        onChange={(e) =>
                          setCapacityInput((p) => ({
                            ...p,
                            readToWriteRatio: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                        Payload (KB)
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={capacityInput.avgPayloadKb}
                        onChange={(e) =>
                          setCapacityInput((p) => ({
                            ...p,
                            avgPayloadKb: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                        Peak Multiplier
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={25}
                        value={capacityInput.peakMultiplier}
                        onChange={(e) =>
                          setCapacityInput((p) => ({
                            ...p,
                            peakMultiplier: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                        Retention (Years)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={capacityInput.retentionYears}
                        onChange={(e) =>
                          setCapacityInput((p) => ({
                            ...p,
                            retentionYears: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Computed Back-of-the-Envelope Readout */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3 space-y-2 font-mono text-[11px] tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Avg QPS (R/W)</span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {capacityEstimate.avgTotalRps.toLocaleString()}/s ({capacityEstimate.avgReadRps.toLocaleString()}R · {capacityEstimate.avgWriteRps.toLocaleString()}W)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Peak QPS</span>
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        {capacityEstimate.peakTotalRps.toLocaleString()} req/s
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Peak Bandwidth</span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {capacityEstimate.peakBandwidthMBps} MB/s
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">
                        Storage ({capacityInput.retentionYears}y)
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {capacityEstimate.totalStorageTb} TB
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Hot Cache (20%)</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {capacityEstimate.recommendedCacheGb} GB RAM
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const target = Math.max(10, capacityEstimate.peakTotalRps);
                      setCustomRps(target);
                      executeRun(loadProfile, target);
                    }}
                    className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Simulate Peak ({capacityEstimate.peakTotalRps.toLocaleString()} RPS)
                  </button>
                </div>
              )}

              {rightTab === "code" && mode === "LLD" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Code2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      Live UML → Code
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(generatedUmlCode);
                            pushToast({
                              title: `Copied ${codeLang} code`,
                              variant: "success",
                            });
                          } catch {
                            pushToast({
                              title: "Could not access clipboard",
                              variant: "error",
                            });
                          }
                        }}
                        title="Copy generated code"
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const meta =
                            UML_CODE_LANGUAGES.find((l) => l.id === codeLang) ||
                            UML_CODE_LANGUAGES[0];
                          const slugName =
                            title.toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
                            "lld-design";
                          const blob = new Blob([generatedUmlCode], {
                            type: "text/plain",
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `${slugName}.${meta.ext}`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        title="Download source file"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-0.5">
                    {UML_CODE_LANGUAGES.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setCodeLang(l.id)}
                        className={`rounded-md py-1 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                          codeLang === l.id
                            ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                            : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                        }`}
                      >
                        {l.label === "TypeScript" ? "TS" : l.label}
                      </button>
                    ))}
                  </div>

                  <pre className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] p-3 font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 max-h-[520px] overflow-y-auto">
                    {generatedUmlCode}
                  </pre>

                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    Synced live from your UML classes, interfaces, enums, and{" "}
                    <span className="font-mono text-zinc-700 dark:text-zinc-300">
                      Implements / Inheritance / Composition
                    </span>{" "}
                    edges.
                  </p>
                </div>
              )}

              {rightTab === "layers" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5" />
                      Layers
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const id = `layer-${Date.now().toString(36).slice(-4)}`;
                        setLayers((ls) => [
                          ...ls,
                          { id, name: `Layer ${ls.length + 1}`, visible: true },
                        ]);
                        setActiveLayerId(id);
                      }}
                      className={iconBtnCls}
                      title="Add Layer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {layers.map((l) => (
                      <div
                        key={l.id}
                        onClick={() => setActiveLayerId(l.id)}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                          activeLayerId === l.id
                            ? "border-blue-500 bg-blue-50/70 text-zinc-950 dark:bg-blue-500/10 dark:text-white"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        <span className="truncate font-medium">{l.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLayers((ls) =>
                              ls.map((x) =>
                                x.id === l.id ? { ...x, visible: !x.visible } : x
                              )
                            );
                          }}
                          className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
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
        )}
      </div>

      {/* ================= QUICK-ADD COMMAND PALETTE (⌘K) ================= */}
      {commandOpen && (
        <div
          onClick={() => setCommandOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-2xs pt-20 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2.5 border-b border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5">
              <Search className="h-4 w-4 text-zinc-400 shrink-0" />
              <input
                ref={cmdInputRef}
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && commandResults.matchingComps.length > 0) {
                    addComponentAt(commandResults.matchingComps[0]);
                    setCommandOpen(false);
                  }
                }}
                placeholder={`Type to add ${mode} components, load templates, or run actions...`}
                className="flex-1 bg-transparent text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none"
              />
              <kbd className="rounded border border-zinc-200 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-3">
              {commandResults.matchingComps.length > 0 && (
                <div>
                  <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Add Component (Enter)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {commandResults.matchingComps.map((comp) => (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => {
                          addComponentAt(comp);
                          setCommandOpen(false);
                        }}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                      >
                        <div
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                          style={{ backgroundColor: `${comp.color}18`, color: comp.color }}
                        >
                          <ComponentIcon name={comp.icon} className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {comp.name}
                          </div>
                          <div className="truncate text-[10px] text-zinc-500">
                            {comp.category}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {commandResults.matchingTpls.length > 0 && (
                <div>
                  <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Starter Templates
                  </div>
                  <div className="space-y-0.5">
                    {commandResults.matchingTpls.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleApplyTemplate(tpl.id)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                      >
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {tpl.name}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {tpl.category}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  Quick Actions
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      executeRun();
                      setCommandOpen(false);
                    }}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 text-emerald-500" />
                    Run Live Simulation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleAutoLayout();
                      setCommandOpen(false);
                    }}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    <Workflow className="h-3.5 w-3.5 text-blue-500" />
                    Auto-Layout Topology
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void copyMermaidToClipboard();
                      setCommandOpen(false);
                    }}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    <FileCode2 className="h-3.5 w-3.5 text-blue-500" />
                    Copy Mermaid Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                      setCommandOpen(false);
                    }}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    {isDark ? (
                      <Sun className="h-3.5 w-3.5 text-amber-500" />
                    ) : (
                      <Moon className="h-3.5 w-3.5 text-zinc-500" />
                    )}
                    Toggle Day / Dark Mode
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= AI / DETERMINISTIC REVIEW MODAL ================= */}
      {reviewOpen && aiReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:text-zinc-200">
                    {aiReview.providerMode}
                  </span>
                  <span className="text-xs text-zinc-500">{aiReview.modelUsed}</span>
                </div>
                <h3 className="mt-2 text-xl font-semibold text-zinc-950 dark:text-white">
                  Architecture Review Report ({aiReview.score}/100)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900/70 rounded-xl p-3.5 border border-zinc-200 dark:border-zinc-800">
              {aiReview.overallAssessment}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                { title: "Strengths", items: aiReview.strengths, color: "text-emerald-700 dark:text-emerald-400" },
                { title: "Weaknesses", items: aiReview.weaknesses, color: "text-rose-700 dark:text-rose-400" },
                { title: "Scalability Concerns", items: aiReview.scalabilityConcerns, color: "text-amber-700 dark:text-amber-400" },
                { title: "Availability Concerns", items: aiReview.availabilityConcerns, color: "text-amber-700 dark:text-amber-400" },
                { title: "Consistency & Security", items: [...aiReview.consistencyConcerns, ...aiReview.securityConcerns], color: "text-blue-700 dark:text-blue-400" },
                { title: "Recommended Improvements", items: aiReview.recommendedImprovements, color: "text-zinc-950 dark:text-zinc-100" },
                { title: "Cost Optimization", items: aiReview.costOptimization, color: "text-teal-700 dark:text-teal-400" },
                { title: "Interview Follow-Up Questions", items: aiReview.followUpQuestions, color: "text-zinc-950 dark:text-zinc-100" },
              ].map((sec) => (
                <div
                  key={sec.title}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5"
                >
                  <h4 className={`font-semibold mb-1.5 ${sec.color}`}>{sec.title}</h4>
                  <ul className="space-y-1 text-zinc-600 dark:text-zinc-300 list-disc pl-4">
                    {(sec.items || []).map((it, idx) => (
                      <li key={idx}>{it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= VERSION HISTORY MODAL ================= */}
      {versionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Version History
              </h3>
              <button
                type="button"
                onClick={() => setVersionsOpen(false)}
                className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {versions.length === 0 ? (
                <p className="text-xs text-zinc-500">No snapshots saved yet.</p>
              ) : (
                versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-zinc-950 dark:text-white">
                        v{v.versionNumber} — {v.label}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        {new Date(v.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => restoreVersion(v.id)}
                      className={subtleBtnCls}
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= KEYBOARD SHORTCUTS MODAL ================= */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                <Keyboard className="h-4 w-4" />
                Studio Shortcuts
              </h3>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {[
                { key: "⌘ / Ctrl + K  or  /", desc: "Quick-Add Command Palette" },
                { key: "⌘ / Ctrl + Enter", desc: "Run / Stop live simulation" },
                { key: "V / H", desc: "Switch between Select and Pan Hand tool" },
                { key: "⌘ / Ctrl + Z", desc: "Undo last change (including Delete/Clear)" },
                { key: "⌘ / Ctrl + ⇧ + Z", desc: "Redo change" },
                { key: "⌘ / Ctrl + C / V", desc: "Copy & paste selected components" },
                { key: "⌘ / Ctrl + \\", desc: "Toggle Focus Mode (hide sidebars)" },
                { key: "Delete / Backspace", desc: "Remove selected node or edge" },
                { key: "?", desc: "Toggle this shortcuts panel" },
              ].map((s) => (
                <div key={s.key} className="flex items-center justify-between py-2">
                  <span className="text-zinc-600 dark:text-zinc-400">{s.desc}</span>
                  <kbd className="rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-800 dark:text-zinc-200">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
