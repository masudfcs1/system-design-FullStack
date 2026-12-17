"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import { BookOpen, Boxes, Code2, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { ArchitectureStudio } from "@/components/studio/ArchitectureStudio";
import { Badge, Card, DifficultyBadge } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface LLDProblem {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  category: string;
  summary: string;
}

interface LLDDetail {
  problem: {
    id: string;
    slug: string;
    title: string;
    description: string;
    functionalRequirements: string[];
    relatedConcepts: string[];
    codeExamples: Record<string, string>;
    starterTemplate: { nodes?: Node[]; edges?: Edge[] };
  };
}

const SOLID_CARDS = [
  { letter: "S", name: "Single Responsibility", tip: "One class should have one clear domain responsibility and one reason to change." },
  { letter: "O", name: "Open / Closed", tip: "Extend behavior via interfaces & strategies instead of editing conditional switch blocks." },
  { letter: "L", name: "Liskov Substitution", tip: "Subclasses must honor base-type contracts without throwing unexpected exceptions." },
  { letter: "I", name: "Interface Segregation", tip: "Prefer small, role-focused interfaces over bloated god interfaces." },
  { letter: "D", name: "Dependency Inversion", tip: "High-level services depend on abstractions/interfaces, never concrete drivers." },
];

export default function LLDStudioPage() {
  const [tab, setTab] = useState<"studio" | "patterns" | "problems">("studio");
  const [selectedSlug, setSelectedSlug] = useState<string>("lld-parking-lot");
  const [codeLang, setCodeLang] = useState<"typescript" | "go" | "python" | "java">("typescript");

  const { data: lldProblems = [] } = useQuery({
    queryKey: ["lld-problems"],
    queryFn: () => apiFetch<LLDProblem[]>("/problems?kind=LLD"),
  });

  const { data: detail } = useQuery({
    queryKey: ["lld-detail", selectedSlug],
    queryFn: () => apiFetch<LLDDetail>(`/problems/${selectedSlug}`),
    enabled: Boolean(selectedSlug),
  });

  const starterNodes: Node[] = detail?.problem?.starterTemplate?.nodes || [
    {
      id: "uml-iface",
      type: "umlNode",
      position: { x: 120, y: 120 },
      data: {
        componentType: "uml-interface",
        label: "FeeStrategy",
        config: { stereotype: "interface", methods: ["+ calculate(mins, type): number"] },
      },
    },
    {
      id: "uml-impl",
      type: "umlNode",
      position: { x: 420, y: 120 },
      data: {
        componentType: "uml-class",
        label: "HourlyFeeStrategy",
        config: { stereotype: "class", fields: ["- baseRate: number"], methods: ["+ calculate(mins, type): number"] },
      },
    },
  ];
  const starterEdges: Edge[] = detail?.problem?.starterTemplate?.edges || [
    { id: "e-uml", source: "uml-impl", target: "uml-iface", label: "Implements" },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="border-b border-slate-800 bg-[#0b1120] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Boxes className="h-4 w-4 text-purple-400" />
          <span className="text-sm font-bold text-white">Low-Level Design (LLD) & UML Studio</span>
          <Badge variant="purple">12 LLD Labs</Badge>
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: "studio", label: "UML Class Canvas", icon: <Boxes className="h-3.5 w-3.5" /> },
            { id: "problems", label: "Code & Problems (12)", icon: <Code2 className="h-3.5 w-3.5" /> },
            { id: "patterns", label: "SOLID & Patterns", icon: <BookOpen className="h-3.5 w-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition ${
                tab === t.id
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "studio" && (
        <div className="flex-1 p-2">
          <ArchitectureStudio
            mode="LLD"
            initialTitle={detail?.problem?.title || "UML Class Architecture"}
            initialNodes={starterNodes}
            initialEdges={starterEdges}
          />
        </div>
      )}

      {tab === "problems" && (
        <div className="flex-1 mx-auto max-w-7xl w-full p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2">
            <h3 className="text-sm font-bold text-white mb-3">12 Core LLD Challenges</h3>
            {lldProblems.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedSlug(p.slug)}
                className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                  selectedSlug === p.slug
                    ? "border-indigo-500/60 bg-indigo-500/10"
                    : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{p.title}</span>
                  <DifficultyBadge difficulty={p.difficulty} />
                </div>
                <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{p.summary}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 space-y-4">
            {detail && (
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-white">{detail.problem.title}</h2>
                  <button
                    onClick={() => setTab("studio")}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    Open UML Diagram in Studio →
                  </button>
                </div>
                <p className="text-sm text-slate-300">{detail.problem.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {(detail.problem.relatedConcepts || []).map((c) => (
                    <Badge key={c} variant="purple">{c}</Badge>
                  ))}
                </div>

                <div className="border-t border-slate-800 pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-200">
                      Reference Implementation
                    </span>
                    <div className="flex gap-1">
                      {(["typescript", "go", "python", "java"] as const).map((lang) => (
                        <button
                          key={lang}
                          onClick={() => setCodeLang(lang)}
                          className={`rounded px-2.5 py-1 text-[11px] font-mono uppercase cursor-pointer ${
                            codeLang === lang
                              ? "bg-indigo-500/25 text-indigo-300 border border-indigo-500/40"
                              : "bg-slate-900 text-slate-400"
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050811] p-4 font-mono text-xs text-cyan-200 leading-relaxed">
                    {detail.problem.codeExamples?.[codeLang] || "// Select a language"}
                  </pre>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {tab === "patterns" && (
        <div className="flex-1 mx-auto max-w-6xl w-full p-6 space-y-8">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              SOLID Architecture Principles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {SOLID_CARDS.map((s) => (
                <Card key={s.letter} className="p-4">
                  <div className="text-2xl font-bold text-indigo-400 font-mono">{s.letter}</div>
                  <div className="mt-1 text-sm font-semibold text-white">{s.name}</div>
                  <p className="mt-1.5 text-xs text-slate-400">{s.tip}</p>
                </Card>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold text-white mb-4">Core Design Pattern Library</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: "Strategy", cat: "Behavioral", use: "Swap pricing, routing, or rate-limiting algorithms at runtime." },
                { name: "State", cat: "Behavioral", use: "Enforce valid transitions in ATM, Elevator, and Order lifecycles." },
                { name: "Observer", cat: "Behavioral", use: "Notify subscribed consumers on order status or inventory changes." },
                { name: "Chain of Responsibility", cat: "Behavioral", use: "Pipeline ATM cash dispensers, HTTP middlewares, and log filters." },
                { name: "Decorator", cat: "Structural", use: "Layer retry policies, promo discounts, or metrics without subclass explosion." },
                { name: "Factory & Builder", cat: "Creational", use: "Encapsulate complex vehicle/spot/notification object construction." },
              ].map((pat) => (
                <Card key={pat.name} className="p-4">
                  <Badge variant="info">{pat.cat}</Badge>
                  <h3 className="mt-2 text-base font-bold text-white">{pat.name}</h3>
                  <p className="mt-1 text-xs text-slate-400">{pat.use}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
