"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  ExternalLink,
  Layers,
  Lightbulb,
  ListChecks,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { ArchitectureStudio } from "@/components/studio/ArchitectureStudio";
import { STUDIO_TEMPLATES } from "@/components/studio/templates";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface LLDProblemSummary {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  category: string;
  summary: string;
  companies?: string[];
  tags?: string[];
  xpReward?: number;
}

interface UmlGraph {
  nodes?: Node[];
  edges?: Edge[];
}

interface LLDDetailResponse {
  problem: {
    id: string;
    slug: string;
    title: string;
    difficulty: string;
    category: string;
    summary: string;
    description: string;
    xpReward?: number;
    companies?: string[];
    tags?: string[];
    functionalRequirements?: string[];
    nonFunctionalRequirements?: string[];
    constraints?: string[];
    hints?: string[];
    relatedConcepts?: string[];
    editorial?: string;
    codeExamples?: Record<string, string> | string;
    starterTemplate?: UmlGraph | string;
    exampleArchitecture?: UmlGraph | string;
  };
}

interface SubmissionResult {
  score?: number;
  xpAwarded?: number;
  feedback?: string;
  status?: string;
}

const SOLID_CARDS = [
  {
    letter: "S",
    name: "Single Responsibility",
    tip: "One class should own one domain responsibility and have one reason to change.",
  },
  {
    letter: "O",
    name: "Open / Closed",
    tip: "Extend behavior via interfaces & strategies instead of editing switch blocks.",
  },
  {
    letter: "L",
    name: "Liskov Substitution",
    tip: "Subtypes must honor base-type contracts without throwing unexpected errors.",
  },
  {
    letter: "I",
    name: "Interface Segregation",
    tip: "Prefer small, role-focused interfaces over bloated god interfaces.",
  },
  {
    letter: "D",
    name: "Dependency Inversion",
    tip: "High-level services depend on abstractions/interfaces, never concrete drivers.",
  },
];

const PATTERN_LIBRARY: {
  id: string;
  name: string;
  cat: string;
  use: string;
  example: string;
  templateId?: string;
  graph?: { nodes: Node[]; edges: Edge[] };
}[] = [
  {
    id: "strategy",
    name: "Strategy",
    cat: "Behavioral",
    use: "Swap pricing, routing, or rate-limiting algorithms at runtime without branching.",
    example: "Parking Fee Calculator, Rate Limiter, Ride Pricing",
    templateId: "lld-rate-limiter",
  },
  {
    id: "state",
    name: "State",
    cat: "Behavioral",
    use: "Encapsulate valid lifecycle transitions in ATM, Elevator, and Order engines.",
    example: "Elevator Car, Vending Machine, Order Workflow",
    templateId: "lld-elevator-state",
  },
  {
    id: "observer",
    name: "Observer",
    cat: "Behavioral",
    use: "Decouple event publishers from subscribers for notifications and audit trails.",
    example: "Stock Ticker, Notification Hub, Order Status Bus",
    templateId: "lld-event-bus",
  },
  {
    id: "chain",
    name: "Chain of Responsibility",
    cat: "Behavioral",
    use: "Pipeline handlers sequentially until one fulfills or transforms the request.",
    example: "ATM Cash Dispenser, HTTP Middleware, Log Filter",
    graph: {
      nodes: [
        {
          id: "cor-base",
          type: "umlNode",
          position: { x: 80, y: 128 },
          data: {
            componentType: "uml-abstract",
            label: "CashDispenser",
            config: {
              stereotype: "abstract",
              fields: ["# next: CashDispenser"],
              methods: [
                "+ setNext(h: CashDispenser): void",
                "+ dispense(amount: int): void",
              ],
            },
          },
        },
        {
          id: "cor-100",
          type: "umlNode",
          position: { x: 400, y: 48 },
          data: {
            componentType: "uml-class",
            label: "Bill100Dispenser",
            config: {
              stereotype: "class",
              fields: ["- denomination: int"],
              methods: ["+ dispense(amount: int): void"],
            },
          },
        },
        {
          id: "cor-20",
          type: "umlNode",
          position: { x: 400, y: 208 },
          data: {
            componentType: "uml-class",
            label: "Bill20Dispenser",
            config: {
              stereotype: "class",
              fields: ["- denomination: int"],
              methods: ["+ dispense(amount: int): void"],
            },
          },
        },
      ],
      edges: [
        { id: "cor-e1", source: "cor-100", target: "cor-base", label: "Inheritance", type: "smoothstep" },
        { id: "cor-e2", source: "cor-20", target: "cor-base", label: "Inheritance", type: "smoothstep" },
      ],
    },
  },
  {
    id: "decorator",
    name: "Decorator",
    cat: "Structural",
    use: "Layer cross-cutting behavior like caching, retries, or discounts dynamically.",
    example: "Coffee Pricing, Retryable HTTP Client, Promo Stack",
    graph: {
      nodes: [
        {
          id: "dec-iface",
          type: "umlNode",
          position: { x: 80, y: 128 },
          data: {
            componentType: "uml-interface",
            label: "DataSource",
            config: {
              stereotype: "interface",
              fields: [],
              methods: ["+ read(key: string): string", "+ write(key: string, val: string): void"],
            },
          },
        },
        {
          id: "dec-core",
          type: "umlNode",
          position: { x: 384, y: 48 },
          data: {
            componentType: "uml-class",
            label: "FileDataSource",
            config: {
              stereotype: "class",
              fields: ["- path: string"],
              methods: ["+ read(key: string): string", "+ write(key: string, val: string): void"],
            },
          },
        },
        {
          id: "dec-wrap",
          type: "umlNode",
          position: { x: 384, y: 224 },
          data: {
            componentType: "uml-class",
            label: "EncryptionDecorator",
            config: {
              stereotype: "class",
              fields: ["- wrapped: DataSource"],
              methods: ["+ read(key: string): string", "+ write(key: string, val: string): void"],
            },
          },
        },
      ],
      edges: [
        { id: "dec-e1", source: "dec-core", target: "dec-iface", label: "Implements", type: "smoothstep" },
        { id: "dec-e2", source: "dec-wrap", target: "dec-iface", label: "Implements", type: "smoothstep" },
        { id: "dec-e3", source: "dec-wrap", target: "dec-iface", label: "Composition", type: "smoothstep" },
      ],
    },
  },
  {
    id: "factory",
    name: "Factory & Repository",
    cat: "Creational",
    use: "Centralize complex entity instantiation and isolate persistence behind interfaces.",
    example: "Parking Lot, Notification Factory, Chess Piece Factory",
    templateId: "lld-parking-lot",
  },
];

function safeParseJson<T>(val: unknown, fallback: T): T {
  if (!val) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function buildFallbackStarterForProblem(slug: string, title: string): { nodes: Node[]; edges: Edge[] } {
  if (slug.includes("parking")) {
    const t = STUDIO_TEMPLATES.find((x) => x.id === "lld-parking-lot");
    if (t) return { nodes: t.nodes, edges: t.edges };
  }
  if (slug.includes("elevator")) {
    const t = STUDIO_TEMPLATES.find((x) => x.id === "lld-elevator-state");
    if (t) return { nodes: t.nodes, edges: t.edges };
  }
  if (slug.includes("rate-limit")) {
    const t = STUDIO_TEMPLATES.find((x) => x.id === "lld-rate-limiter");
    if (t) return { nodes: t.nodes, edges: t.edges };
  }

  const cleanBase =
    title
      .replace(/^design\s+(a|an|the)?\s*/i, "")
      .replace(/[^a-zA-Z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join("") || "Domain";

  return {
    nodes: [
      {
        id: `${slug}-svc`,
        type: "umlNode",
        position: { x: 64, y: 128 },
        data: {
          componentType: "uml-service",
          label: `${cleanBase}Service`,
          config: {
            stereotype: "service",
            fields: [`- repo: ${cleanBase}Repository`, `- strategy: ${cleanBase}Strategy`],
            methods: ["+ execute(req: Request): Result"],
          },
        },
      },
      {
        id: `${slug}-iface`,
        type: "umlNode",
        position: { x: 384, y: 64 },
        data: {
          componentType: "uml-interface",
          label: `${cleanBase}Strategy`,
          config: {
            stereotype: "interface",
            fields: [],
            methods: ["+ apply(ctx: Context): boolean"],
          },
        },
      },
      {
        id: `${slug}-repo`,
        type: "umlNode",
        position: { x: 384, y: 224 },
        data: {
          componentType: "uml-repository",
          label: `${cleanBase}Repository`,
          config: {
            stereotype: "repository",
            fields: [],
            methods: ["+ findById(id: string): Entity", "+ save(e: Entity): void"],
          },
        },
      },
      {
        id: `${slug}-impl`,
        type: "umlNode",
        position: { x: 704, y: 64 },
        data: {
          componentType: "uml-class",
          label: `Default${cleanBase}Strategy`,
          config: {
            stereotype: "class",
            fields: ["- maxRetries: int"],
            methods: ["+ apply(ctx: Context): boolean"],
          },
        },
      },
    ],
    edges: [
      { id: `${slug}-e1`, source: `${slug}-svc`, target: `${slug}-iface`, label: "Uses", type: "smoothstep" },
      { id: `${slug}-e2`, source: `${slug}-svc`, target: `${slug}-repo`, label: "Uses", type: "smoothstep" },
      { id: `${slug}-e3`, source: `${slug}-impl`, target: `${slug}-iface`, label: "Implements", type: "smoothstep" },
    ],
  };
}

function DifficultyPill({ difficulty }: { difficulty: string }) {
  const d = difficulty?.toUpperCase() || "MEDIUM";
  const cls: Record<string, string> = {
    EASY: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/25",
    MEDIUM: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/25",
    HARD: "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/25",
  };
  return (
    <span
      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
        cls[d] ||
        "text-zinc-700 bg-zinc-100 border-zinc-200 dark:text-zinc-300 dark:bg-zinc-800 dark:border-zinc-700"
      }`}
    >
      {d}
    </span>
  );
}

export default function LLDStudioPage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);

  const [tab, setTab] = useState<"studio" | "problems" | "patterns">("studio");
  const [selectedSlug, setSelectedSlug] = useState<string>("lld-parking-lot");
  const [problemDrawerOpen, setProblemDrawerOpen] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [panelTab, setPanelTab] = useState<"brief" | "hints" | "reference">("brief");
  const [revealedHints, setRevealedHints] = useState<number>(1);
  const [checkedReqs, setCheckedReqs] = useState<Record<string, boolean>>({});
  const [codeLang, setCodeLang] = useState<"typescript" | "go" | "python" | "java">("typescript");
  const [customGraph, setCustomGraph] = useState<{
    title: string;
    nodes: Node[];
    edges: Edge[];
  } | null>(null);
  const [lastSubmission, setLastSubmission] = useState<SubmissionResult | null>(null);

  // All Problems Catalog Filters
  const [catalogSearch, setCatalogSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const { data: lldProblems = [], isLoading: loadingList } = useQuery({
    queryKey: ["lld-problems"],
    queryFn: () => apiFetch<LLDProblemSummary[]>("/problems?kind=LLD"),
  });

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ["lld-detail", selectedSlug],
    queryFn: () => apiFetch<LLDDetailResponse>(`/problems/${selectedSlug}`),
    enabled: Boolean(selectedSlug),
  });

  const activeProblem = detail?.problem;

  const parsedCodeExamples = useMemo(() => {
    const raw = safeParseJson<Record<string, string>>(activeProblem?.codeExamples, {});
    return raw && typeof raw === "object" ? raw : {};
  }, [activeProblem?.codeExamples]);

  const parsedStarter = useMemo(() => {
    const raw = safeParseJson<UmlGraph>(activeProblem?.starterTemplate, {});
    if (Array.isArray(raw?.nodes) && raw.nodes.length > 0) {
      return { nodes: raw.nodes, edges: raw.edges || [] };
    }
    return buildFallbackStarterForProblem(
      selectedSlug,
      activeProblem?.title || "Parking Lot"
    );
  }, [activeProblem?.starterTemplate, activeProblem?.title, selectedSlug]);

  const parsedExample = useMemo(() => {
    const raw = safeParseJson<UmlGraph>(activeProblem?.exampleArchitecture, {});
    if (Array.isArray(raw?.nodes) && raw.nodes.length > 0) {
      return { nodes: raw.nodes, edges: raw.edges || [] };
    }
    return buildFallbackStarterForProblem(
      selectedSlug,
      activeProblem?.title || "Parking Lot"
    );
  }, [activeProblem?.exampleArchitecture, activeProblem?.title, selectedSlug]);

  const studioTitle = customGraph?.title || activeProblem?.title || "LLD UML Studio";
  const studioNodes = customGraph?.nodes || parsedStarter.nodes;
  const studioEdges = customGraph?.edges || parsedStarter.edges;

  const categories = useMemo(() => {
    const set = new Set<string>(["ALL"]);
    lldProblems.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [lldProblems]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return lldProblems.filter((p) => {
      if (difficultyFilter !== "ALL" && p.difficulty.toUpperCase() !== difficultyFilter) {
        return false;
      }
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.companies || []).some((c) => c.toLowerCase().includes(q)) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [lldProblems, catalogSearch, difficultyFilter, categoryFilter]);

  const filteredPicker = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return lldProblems;
    return lldProblems.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.companies || []).some((c) => c.toLowerCase().includes(q))
    );
  }, [lldProblems, pickerSearch]);

  const selectProblem = (slug: string, switchToStudio = false) => {
    setSelectedSlug(slug);
    setCustomGraph(null);
    setPickerOpen(false);
    setRevealedHints(1);
    setLastSubmission(null);
    if (switchToStudio) setTab("studio");
  };

  const handleLoadPattern = (pat: (typeof PATTERN_LIBRARY)[number]) => {
    if (pat.templateId) {
      const tpl = STUDIO_TEMPLATES.find((t) => t.id === pat.templateId);
      if (tpl) {
        setCustomGraph({
          title: `${pat.name} Pattern — ${tpl.name}`,
          nodes: tpl.nodes,
          edges: tpl.edges,
        });
        setTab("studio");
        pushToast({ title: `Loaded ${pat.name} UML scaffold`, variant: "success" });
        return;
      }
    }
    if (pat.graph) {
      setCustomGraph({
        title: `${pat.name} Design Pattern`,
        nodes: pat.graph.nodes,
        edges: pat.graph.edges,
      });
      setTab("studio");
      pushToast({ title: `Loaded ${pat.name} UML scaffold`, variant: "success" });
    }
  };

  const handleSubmitDesign = async (nodes: Node[], edges: Edge[]) => {
    if (!user) {
      pushToast({
        title: "Sign in to submit & earn XP",
        description: "You can still run local SOLID checks and export code freely.",
        variant: "warning",
      });
      return;
    }
    try {
      const res = await apiFetch<SubmissionResult>(
        `/problems/${selectedSlug}/submit`,
        {
          method: "POST",
          body: JSON.stringify({
            kind: "LLD",
            nodes,
            edges,
            notes: `Submitted from LLD Studio (${nodes.length} classes, ${edges.length} relationships)`,
          }),
        }
      );
      setLastSubmission(res);
      pushToast({
        title: `Graded: ${res.score ?? 85}/100${res.xpAwarded ? ` (+${res.xpAwarded} XP)` : ""}`,
        description: res.feedback || "Solution recorded to your engineering profile.",
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Could not grade design",
        variant: "error",
      });
    }
  };

  const totalCount = lldProblems.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50">
      <Navbar />

      {/* Top LLD Workspace Bar */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0d0d10] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {tab === "studio" && (
            <button
              type="button"
              onClick={() => setProblemDrawerOpen((v) => !v)}
              title={problemDrawerOpen ? "Hide problem brief" : "Show problem brief"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
            >
              {problemDrawerOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
          )}
          <Boxes className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
            Low-Level Design (LLD) Studio
          </span>
          <span className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:text-zinc-400 shrink-0">
            {totalCount || "..."} Problems
          </span>
        </div>

        <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5">
          {[
            { id: "studio", label: "Studio Workbench", icon: <Boxes className="h-3.5 w-3.5" /> },
            {
              id: "problems",
              label: `All Problems (${totalCount || 0})`,
              icon: <Code2 className="h-3.5 w-3.5" />,
            },
            { id: "patterns", label: "SOLID & Patterns", icon: <BookOpen className="h-3.5 w-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                tab === t.id
                  ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ================= TAB 1: SPLIT-PANE STUDIO WORKBENCH ================= */}
      {tab === "studio" && (
        <div className="flex-1 flex min-h-0 h-[calc(100vh-7.25rem)] p-2 gap-2">
          {/* Left Collapsible LLD Problem Brief & Switcher Panel */}
          {problemDrawerOpen && (
            <aside className="w-[360px] xl:w-[400px] shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] flex flex-col min-h-0 overflow-hidden shadow-xs">
              {/* Problem Switcher Trigger */}
              <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 relative">
                <button
                  type="button"
                  onClick={() => setPickerOpen((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-left hover:border-blue-500/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        Active Problem
                      </span>
                      {activeProblem?.difficulty && (
                        <DifficultyPill difficulty={activeProblem.difficulty} />
                      )}
                      {activeProblem?.xpReward && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
                          <Award className="h-3 w-3" />+{activeProblem.xpReward} XP
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-zinc-950 dark:text-white truncate">
                      {activeProblem?.title || "Select an LLD Problem"}
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${
                      pickerOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* Dropdown list of all 22 LLD problems */}
                {pickerOpen && (
                  <div className="absolute left-3 right-3 top-[calc(100%-4px)] z-30 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden">
                    <div className="p-2 border-b border-zinc-200 dark:border-zinc-800 relative">
                      <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder={`Search ${totalCount} LLD problems or companies...`}
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-7 pr-2.5 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      {filteredPicker.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => selectProblem(p.slug)}
                          className={`w-full px-3 py-2 text-left transition-colors cursor-pointer ${
                            p.slug === selectedSlug
                              ? "bg-blue-50/70 dark:bg-blue-500/10"
                              : "hover:bg-zinc-50 dark:hover:bg-zinc-900/70"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-950 dark:text-white truncate">
                              {p.title}
                            </span>
                            <DifficultyPill difficulty={p.difficulty} />
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-zinc-500">
                            <span className="truncate">{p.category}</span>
                            {p.companies && p.companies.length > 0 && (
                              <span className="font-mono shrink-0">
                                {p.companies.slice(0, 2).join(" · ")}
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                      {filteredPicker.length === 0 && (
                        <div className="p-4 text-center text-xs text-zinc-500">
                          No matching LLD problems.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Panel Sub-Tabs: Brief / Hints / Reference Code */}
              <div className="grid grid-cols-3 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-medium">
                {[
                  { id: "brief", label: "Brief" },
                  {
                    id: "hints",
                    label: `Hints (${activeProblem?.hints?.length || 0})`,
                  },
                  { id: "reference", label: "Ref Code" },
                ].map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setPanelTab(pt.id as typeof panelTab)}
                    className={`py-2.5 border-b-2 transition-colors cursor-pointer ${
                      panelTab === pt.id
                        ? "border-blue-600 dark:border-blue-500 text-zinc-950 dark:text-white bg-zinc-50/70 dark:bg-zinc-900/50"
                        : "border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>

              {/* Panel Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                {lastSubmission && (
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 p-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-emerald-800 dark:text-emerald-300">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Design Graded
                      </span>
                      <span className="font-mono">{lastSubmission.score ?? 85}/100</span>
                    </div>
                    {lastSubmission.feedback && (
                      <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300/90">
                        {lastSubmission.feedback}
                      </p>
                    )}
                  </div>
                )}

                {loadingDetail ? (
                  <div className="space-y-2.5 animate-pulse">
                    <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                    <div className="h-16 rounded bg-zinc-100 dark:bg-zinc-900" />
                    <div className="h-24 rounded bg-zinc-100 dark:bg-zinc-900" />
                  </div>
                ) : activeProblem ? (
                  <>
                    {panelTab === "brief" && (
                      <div className="space-y-4">
                        <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                          {activeProblem.description}
                        </p>

                        {activeProblem.companies && activeProblem.companies.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {activeProblem.companies.map((c) => (
                              <span
                                key={c}
                                className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:text-zinc-300"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        )}

                        {activeProblem.functionalRequirements &&
                          activeProblem.functionalRequirements.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                <ListChecks className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                                Functional Requirements
                              </div>
                              <div className="space-y-1.5">
                                {activeProblem.functionalRequirements.map((req, idx) => {
                                  const key = `${selectedSlug}-${idx}`;
                                  const done = Boolean(checkedReqs[key]);
                                  return (
                                    <label
                                      key={key}
                                      className="flex items-start gap-2 rounded-lg border border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40 p-2 text-xs cursor-pointer hover:border-zinc-300 dark:hover:border-zinc-700"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={done}
                                        onChange={(e) =>
                                          setCheckedReqs((prev) => ({
                                            ...prev,
                                            [key]: e.target.checked,
                                          }))
                                        }
                                        className="mt-0.5 accent-blue-600"
                                      />
                                      <span
                                        className={
                                          done
                                            ? "line-through text-zinc-400 dark:text-zinc-500"
                                            : "text-zinc-700 dark:text-zinc-200 leading-relaxed"
                                        }
                                      >
                                        {req}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                        {activeProblem.nonFunctionalRequirements &&
                          activeProblem.nonFunctionalRequirements.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                Non-Functional &amp; Quality Attributes
                              </div>
                              <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-300 list-disc pl-4">
                                {activeProblem.nonFunctionalRequirements.map((item, i) => (
                                  <li key={i}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                        {activeProblem.constraints &&
                          activeProblem.constraints.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                Constraints &amp; Edge Cases
                              </div>
                              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-2.5 space-y-1 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                                {activeProblem.constraints.map((c, i) => (
                                  <div key={i}>• {c}</div>
                                ))}
                              </div>
                            </div>
                          )}

                        {activeProblem.relatedConcepts &&
                          activeProblem.relatedConcepts.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                Recommended Patterns
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {activeProblem.relatedConcepts.map((c) => (
                                  <span
                                    key={c}
                                    className="rounded border border-blue-200/80 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 px-2 py-0.5 font-mono text-[10px] text-blue-700 dark:text-blue-300"
                                  >
                                    {c}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                    )}

                    {panelTab === "hints" && (
                      <div className="space-y-3">
                        {(activeProblem.hints || []).slice(0, revealedHints).map((h, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 p-3 text-xs text-amber-950 dark:text-amber-100 leading-relaxed"
                          >
                            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-amber-700 dark:text-amber-400 mb-1">
                              <Lightbulb className="h-3 w-3" />
                              Hint {i + 1} of {activeProblem.hints?.length}
                            </div>
                            {h}
                          </div>
                        ))}

                        {(activeProblem.hints?.length || 0) > revealedHints && (
                          <button
                            type="button"
                            onClick={() => setRevealedHints((n) => n + 1)}
                            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-blue-500 cursor-pointer"
                          >
                            Reveal Next Hint ({revealedHints}/{activeProblem.hints?.length})
                          </button>
                        )}

                        {activeProblem.editorial && (
                          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                              Design Editorial
                            </div>
                            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                              {activeProblem.editorial}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {panelTab === "reference" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="grid grid-cols-4 gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-0.5 flex-1">
                            {(["typescript", "go", "java", "python"] as const).map(
                              (lang) => (
                                <button
                                  key={lang}
                                  type="button"
                                  onClick={() => setCodeLang(lang)}
                                  className={`rounded-md py-1 font-mono text-[10px] uppercase cursor-pointer transition-colors ${
                                    codeLang === lang
                                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white font-semibold shadow-2xs"
                                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                                  }`}
                                >
                                  {lang === "typescript" ? "TS" : lang}
                                </button>
                              )
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const code = parsedCodeExamples[codeLang] || "";
                              if (!code) return;
                              try {
                                await navigator.clipboard.writeText(code);
                                pushToast({ title: "Copied reference code", variant: "success" });
                              } catch {
                                pushToast({ title: "Could not access clipboard", variant: "error" });
                              }
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                            Copy
                          </button>
                        </div>
                        <pre className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] p-3 font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200">
                          {parsedCodeExamples[codeLang] ||
                            "// Reference implementation not available for this language.\n// Switch to the Code tab on the right to generate live code from your UML diagram."}
                        </pre>
                      </div>
                    )}
                  </>
                ) : null}
              </div>

              {/* Bottom Problem Panel Action Bar */}
              <div className="p-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCustomGraph({
                      title: activeProblem?.title || "LLD Starter",
                      nodes: parsedStarter.nodes,
                      edges: parsedStarter.edges,
                    });
                    pushToast({ title: "Loaded starter UML diagram", variant: "info" });
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Starter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomGraph({
                      title: `${activeProblem?.title || "LLD"} (Reference)`,
                      nodes: parsedExample.nodes,
                      edges: parsedExample.edges,
                    });
                    pushToast({ title: "Loaded reference UML diagram", variant: "success" });
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-500/10 px-2 text-[11px] font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-500/20 cursor-pointer"
                >
                  <Layers className="h-3 w-3" />
                  Reference UML
                </button>
                <Link
                  href={`/problems/${selectedSlug}`}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
                >
                  Full Page
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </aside>
          )}

          {/* Right: Full Interactive UML ArchitectureStudio */}
          <div className="flex-1 min-w-0 h-full">
            <ArchitectureStudio
              mode="LLD"
              fillHeight
              initialTitle={studioTitle}
              initialNodes={studioNodes}
              initialEdges={studioEdges}
              problemContext={activeProblem?.description || ""}
              onSubmitSolution={handleSubmitDesign}
              submitLabel="Submit & Grade"
            />
          </div>
        </div>
      )}

      {/* ================= TAB 2: ALL 22 LLD PROBLEMS EXPLORER ================= */}
      {tab === "problems" && (
        <div className="flex-1 mx-auto max-w-7xl w-full p-4 sm:p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                Low-Level Design Problem Bank
              </h1>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {totalCount} interview-grade object-oriented design challenges with UML starter kits, SOLID grading, and multi-language code generation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Search problems, companies..."
                  className="h-9 w-56 sm:w-64 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] pl-8 pr-3 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-0.5">
                {["ALL", "EASY", "MEDIUM", "HARD"].map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficultyFilter(diff)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-medium cursor-pointer transition-colors ${
                      difficultyFilter === diff
                        ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3 text-xs text-zinc-800 dark:text-zinc-200 focus:border-blue-500 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "ALL" ? "All Categories" : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingList ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-44 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCatalog.map((p) => {
                const isSelected = p.slug === selectedSlug;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between transition-colors bg-white dark:bg-[#111114] ${
                      isSelected
                        ? "border-blue-500 ring-1 ring-blue-500/20"
                        : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          {p.category}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <DifficultyPill difficulty={p.difficulty} />
                          {p.xpReward && (
                            <span className="font-mono text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                              +{p.xpReward} XP
                            </span>
                          )}
                        </div>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-zinc-950 dark:text-white">
                        {p.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                        {p.summary}
                      </p>

                      {p.companies && p.companies.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {p.companies.slice(0, 4).map((c) => (
                            <span
                              key={c}
                              className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:text-zinc-400"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => selectProblem(p.slug, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                      >
                        Open in UML Studio
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <Link
                        href={`/problems/${p.slug}`}
                        className="text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loadingList && filteredCatalog.length === 0 && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-10 text-center text-sm text-zinc-500">
              No LLD problems match your filters. Try clearing the search or category filter.
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: SOLID & INTERACTIVE PATTERNS ================= */}
      {tab === "patterns" && (
        <div className="flex-1 mx-auto max-w-6xl w-full p-6 space-y-8">
          <div>
            <h2 className="text-xl font-semibold text-zinc-950 dark:text-white flex items-center gap-2 mb-4">
              <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              SOLID Architecture Principles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
              {SOLID_CARDS.map((s) => (
                <div key={s.letter} className="p-4">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 font-mono">
                    {s.letter}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">
                    {s.name}
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {s.tip}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-zinc-950 dark:text-white">
                  Interactive Design Pattern Library
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Load any pattern directly into the UML Studio canvas and inspect its generated TypeScript, Go, Java, and Python code.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PATTERN_LIBRARY.map((pat) => (
                <div
                  key={pat.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold">
                      {pat.cat}
                    </span>
                    <h3 className="mt-1.5 text-base font-semibold text-zinc-950 dark:text-white">
                      {pat.name}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {pat.use}
                    </p>
                    <p className="mt-2 font-mono text-[10px] text-zinc-500">
                      Used in: {pat.example}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLoadPattern(pat)}
                    className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 py-2 text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    Load Pattern into Canvas
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
