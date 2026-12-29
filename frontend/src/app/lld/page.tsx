"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import { BookOpen, Boxes, Code2, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { ArchitectureStudio } from "@/components/studio/ArchitectureStudio";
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
        config: {
          stereotype: "class",
          fields: ["- baseRate: number"],
          methods: ["+ calculate(mins, type): number"],
        },
      },
    },
  ];
  const starterEdges: Edge[] = detail?.problem?.starterTemplate?.edges || [
    { id: "e-uml", source: "uml-impl", target: "uml-iface", type: "smoothstep", label: "Implements" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50">
      <Navbar />

      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0d0d10] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Boxes className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-semibold text-zinc-950 dark:text-white">
            Low-Level Design (LLD) &amp; UML Studio
          </span>
          <span className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
            12 LLD Labs
          </span>
        </div>

        <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5">
          {[
            { id: "studio", label: "UML Canvas", icon: <Boxes className="h-3.5 w-3.5" /> },
            { id: "problems", label: "Code & Problems (12)", icon: <Code2 className="h-3.5 w-3.5" /> },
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
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white mb-3">
              12 Core LLD Challenges
            </h3>
            {lldProblems.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedSlug(p.slug)}
                className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                  selectedSlug === p.slug
                    ? "border-blue-500 bg-blue-50/60 dark:bg-blue-500/10"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-950 dark:text-white">
                    {p.title}
                  </span>
                  <DifficultyPill difficulty={p.difficulty} />
                </div>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                  {p.summary}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 space-y-4">
            {detail && (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold text-zinc-950 dark:text-white">
                    {detail.problem.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("studio")}
                    className="rounded-lg bg-zinc-950 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    Open UML Diagram in Studio →
                  </button>
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {detail.problem.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(detail.problem.relatedConcepts || []).map((c) => (
                    <span
                      key={c}
                      className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-700 dark:text-zinc-300"
                    >
                      {c}
                    </span>
                  ))}
                </div>

                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                      Reference Implementation
                    </span>
                    <div className="flex gap-1">
                      {(["typescript", "go", "python", "java"] as const).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setCodeLang(lang)}
                          className={`rounded px-2.5 py-1 text-[11px] font-mono uppercase cursor-pointer transition-colors ${
                            codeLang === lang
                              ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold"
                              : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] p-4 font-mono text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                    {detail.problem.codeExamples?.[codeLang] || "// Select a language"}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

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
            <h2 className="text-xl font-semibold text-zinc-950 dark:text-white mb-4">
              Core Design Pattern Library
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { name: "Strategy", cat: "Behavioral", use: "Swap pricing, routing, or rate-limiting algorithms at runtime." },
                { name: "State", cat: "Behavioral", use: "Enforce valid transitions in ATM, Elevator, and Order lifecycles." },
                { name: "Observer", cat: "Behavioral", use: "Notify subscribed consumers on order status or inventory changes." },
                { name: "Chain of Responsibility", cat: "Behavioral", use: "Pipeline ATM cash dispensers, HTTP middlewares, and log filters." },
                { name: "Decorator", cat: "Structural", use: "Layer retry policies, promo discounts, or metrics without subclass explosion." },
                { name: "Factory & Builder", cat: "Creational", use: "Encapsulate complex vehicle/spot/notification object construction." },
              ].map((pat) => (
                <div
                  key={pat.name}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4"
                >
                  <span className="font-mono text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold">
                    {pat.cat}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-zinc-950 dark:text-white">
                    {pat.name}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {pat.use}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
