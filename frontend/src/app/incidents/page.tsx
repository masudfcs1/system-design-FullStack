"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Flame,
  Play,
  Search,
  ShieldAlert,
  Timer,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  Badge,
  Button,
  Card,
  DifficultyBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface IncidentItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  summary: string;
  xpReward: number;
}

export default function IncidentsCatalogPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [difficulty, setDifficulty] = useState("ALL");

  const { data: incidents = [], isLoading } = useQuery({
    queryKey: ["incidents"],
    queryFn: () => apiFetch<IncidentItem[]>("/incidents"),
  });

  const categories = useMemo(() => {
    const set = new Set(["ALL"]);
    incidents.forEach((i) => set.add(i.category));
    return Array.from(set);
  }, [incidents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((i) => {
      if (category !== "ALL" && i.category !== category) return false;
      if (difficulty !== "ALL" && i.difficulty !== difficulty) return false;
      if (q && !`${i.title} ${i.summary} ${i.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [incidents, search, category, difficulty]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge variant="danger" className="mb-2">
              <Flame className="h-3.5 w-3.5" /> Deterministic Incident Simulation Engine
            </Badge>
            <h1 className="text-3xl font-bold text-white">
              Real-World Engineering Incident Lab
            </h1>
            <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
              Step into live simulated production outages. Inspect telemetry, read
              service logs, pinpoint root causes, apply architectural fixes, and
              recover SLAs before error budgets burn.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
              <Activity className="h-4 w-4 text-emerald-400" />
              {incidents.length} Production Scenarios
            </span>
          </div>
        </div>

        {/* Filters */}
        <Card className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search outages (e.g., Redis, Kafka, DDoS, Replication)..."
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

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-48" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((inc) => (
              <Card
                key={inc.id}
                className="p-5 flex flex-col justify-between hover:border-rose-500/40 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="info">{inc.category}</Badge>
                    <DifficultyBadge difficulty={inc.difficulty} />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-white flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
                    {inc.title}
                  </h3>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                    {inc.summary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono text-indigo-400">+{inc.xpReward} XP</span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Timer className="h-3.5 w-3.5" /> Live Telemetry
                    </span>
                  </div>
                  <Link href={`/incidents/${inc.slug}`}>
                    <Button size="sm" variant="danger">
                      <Play className="h-3.5 w-3.5" /> Simulate
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
