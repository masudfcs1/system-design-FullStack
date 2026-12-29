"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  Building2,
  CheckCircle2,
  Flame,
  Search,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  Badge,
  Card,
  DifficultyBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface ProblemRow {
  id: string;
  slug: string;
  title: string;
  kind: "HLD" | "LLD";
  difficulty: string;
  category: string;
  summary: string;
  companies?: string[];
  tags?: string[];
  isTop100?: boolean;
  frequencyRank?: number;
  xpReward: number;
  acceptanceRate: number;
  totalSubmissions: number;
  solved: boolean;
  bookmarked: boolean;
}

const FEATURED_COMPANIES = [
  "ALL",
  "Google",
  "Meta",
  "Amazon",
  "Netflix",
  "Uber",
  "Stripe",
  "Microsoft",
  "Apple",
  "Cloudflare",
  "Datadog",
  "OpenAI",
  "Airbnb",
  "LinkedIn",
  "Discord",
  "Spotify",
];

export default function ProblemsPage() {
  const [kind, setKind] = useState<"ALL" | "HLD" | "LLD">("ALL");
  const [difficulty, setDifficulty] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [company, setCompany] = useState("ALL");
  const [top100Only, setTop100Only] = useState(true);
  const [search, setSearch] = useState("");

  const { data: problems = [], isLoading } = useQuery({
    queryKey: ["problems-list"],
    queryFn: () => apiFetch<ProblemRow[]>("/problems"),
  });

  const categories = useMemo(() => {
    const s = new Set(["ALL"]);
    problems.forEach((p) => s.add(p.category));
    return Array.from(s);
  }, [problems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return problems.filter((p) => {
      if (top100Only && p.isTop100 === false) return false;
      if (kind !== "ALL" && p.kind !== kind) return false;
      if (difficulty !== "ALL" && p.difficulty !== difficulty) return false;
      if (category !== "ALL" && p.category !== category) return false;
      if (
        company !== "ALL" &&
        !(p.companies || []).some(
          (c) => c.toLowerCase() === company.toLowerCase()
        )
      ) {
        return false;
      }
      if (q) {
        const text = `${p.title} ${p.category} ${p.summary} ${(p.companies || []).join(" ")} ${(p.tags || []).join(" ")}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [problems, kind, difficulty, category, company, top100Only, search]);

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-semibold mb-1.5">
              Top 100 Interview Library
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
              System Design Problems ({filtered.length})
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Curated High-Level Design &amp; Low-Level Design questions organized by category, company, and difficulty.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTop100Only((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                top100Only
                  ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Top 100
            </button>
            <div className="inline-flex gap-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5">
              {(["ALL", "HLD", "LLD"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                    kind === k
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {k === "ALL" ? `All (${problems.length})` : k}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Company Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="flex items-center gap-1 text-xs font-medium text-zinc-500 shrink-0 mr-1">
            <Building2 className="h-3.5 w-3.5" />
            Company:
          </span>
          {FEATURED_COMPANIES.map((comp) => (
            <button
              key={comp}
              type="button"
              onClick={() => setCompany(comp)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium border shrink-0 cursor-pointer transition-colors ${
                company === comp
                  ? "border-zinc-950 bg-zinc-950 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              {comp === "ALL" ? "All Companies" : comp}
            </button>
          ))}
        </div>

        {/* Search + Category + Difficulty */}
        <Card className="p-3.5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Top 100 (Google, Meta, Amazon, Kafka, Redis, CRDT, LLM)..."
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-9 pr-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "ALL" ? "All Categories" : c}
              </option>
            ))}
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200"
          >
            {["ALL", "EASY", "MEDIUM", "HARD", "EXPERT"].map((d) => (
              <option key={d} value={d}>
                {d === "ALL" ? "All Difficulties" : d}
              </option>
            ))}
          </select>
        </Card>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-zinc-500 font-mono uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Challenge</th>
                    <th className="py-3 px-4">Track</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Companies</th>
                    <th className="py-3 px-4">Difficulty</th>
                    <th className="py-3 px-4">Acceptance</th>
                    <th className="py-3 px-4 text-right">Reward</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {filtered.map((p, idx) => (
                    <tr
                      key={p.id}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-zinc-500">
                        <div className="flex items-center gap-1.5">
                          <span>{p.frequencyRank ?? idx + 1}</span>
                          {p.solved && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          )}
                          {p.bookmarked && (
                            <Bookmark className="h-3 w-3 text-amber-500 fill-amber-500" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/problems/${p.slug}`}
                          className="font-semibold text-zinc-950 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          {p.title}
                        </Link>
                        <div className="text-[11px] text-zinc-500 truncate max-w-md">
                          {p.summary}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={p.kind === "LLD" ? "default" : "info"}>
                          {p.kind}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-300">
                        {p.category}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[190px]">
                          {(p.companies || []).slice(0, 3).map((comp) => (
                            <button
                              key={comp}
                              type="button"
                              onClick={() => setCompany(comp)}
                              className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-600 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                            >
                              {comp}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <DifficultyBadge difficulty={p.difficulty} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-zinc-500 tabular-nums">
                        {p.acceptanceRate.toFixed(0)}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-blue-600 dark:text-blue-400 font-medium tabular-nums">
                        +{p.xpReward} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
}
