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
  Sparkles,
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
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="purple" className="mb-2">
              <Sparkles className="h-3.5 w-3.5" /> Top 100 FAANG & Staff Interview Problems
            </Badge>
            <h1 className="text-3xl font-bold text-white">
              System Design Problems ({filtered.length})
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Curated Top 100 High-Level Design & Low-Level Design questions organized by category, company, and difficulty.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTop100Only((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                top100Only
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  : "border-slate-800 bg-slate-900 text-slate-400"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Top 100
            </button>
            <div className="flex gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
              {(["ALL", "HLD", "LLD"] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setKind(k)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    kind === k
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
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
          <span className="flex items-center gap-1 text-xs font-medium text-slate-400 shrink-0 mr-1">
            <Building2 className="h-3.5 w-3.5 text-indigo-400" />
            Company:
          </span>
          {FEATURED_COMPANIES.map((comp) => (
            <button
              key={comp}
              onClick={() => setCompany(comp)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium border shrink-0 cursor-pointer transition ${
                company === comp
                  ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                  : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white"
              }`}
            >
              {comp === "ALL" ? "All Companies" : comp}
            </button>
          ))}
        </div>

        {/* Search + Category + Difficulty */}
        <Card className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Top 100 (Google, Meta, Amazon, Kafka, Redis, CRDT, LLM)..."
              className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-9 pr-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200"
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
            className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200"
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
                <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px]">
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
                <tbody className="divide-y divide-slate-800/70">
                  {filtered.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-slate-900/50 transition">
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <span>{p.frequencyRank ?? idx + 1}</span>
                          {p.solved && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          )}
                          {p.bookmarked && (
                            <Bookmark className="h-3 w-3 text-amber-400 fill-amber-400" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/problems/${p.slug}`}
                          className="font-semibold text-white hover:text-indigo-400 transition"
                        >
                          {p.title}
                        </Link>
                        <div className="text-[11px] text-slate-500 truncate max-w-md">
                          {p.summary}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant={p.kind === "LLD" ? "purple" : "info"}>
                          {p.kind}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">{p.category}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[190px]">
                          {(p.companies || []).slice(0, 3).map((comp) => (
                            <button
                              key={comp}
                              onClick={() => setCompany(comp)}
                              className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300 hover:text-indigo-300 cursor-pointer"
                            >
                              {comp}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <DifficultyBadge difficulty={p.difficulty} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {p.acceptanceRate.toFixed(0)}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-indigo-400">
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
