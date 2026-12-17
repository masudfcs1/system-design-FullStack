"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award, Medal, Trophy } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface LeaderboardRow {
  id: string;
  totalXp: number;
  weeklyXp: number;
  monthlyXp: number;
  problemsSolved: number;
  designsCompleted: number;
  incidentsResolved: number;
  user: {
    name?: string;
    email: string;
    profile?: { username: string; title?: string };
  };
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  category: string;
  xpReward: number;
}

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<"all" | "monthly" | "weekly">("all");

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["leaderboard", period],
    queryFn: () => apiFetch<LeaderboardRow[]>(`/leaderboard?period=${period}`),
  });

  const { data: achievements = [] } = useQuery({
    queryKey: ["achievements-all"],
    queryFn: () => apiFetch<Achievement[]>("/achievements"),
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="warning" className="mb-2">
              <Trophy className="h-3.5 w-3.5" /> Engineering Rankings
            </Badge>
            <h1 className="text-3xl font-bold text-white">Global Leaderboard</h1>
            <p className="mt-1 text-sm text-slate-400">
              Earn XP by solving architecture challenges, resolving live incidents, and completing courses.
            </p>
          </div>
          <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
            {(["all", "monthly", "weekly"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  period === p ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                {p === "all" ? "All Time" : p}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-72" />
        ) : (
          <Card className="overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Engineer</th>
                  <th className="py-3 px-4">Problems</th>
                  <th className="py-3 px-4">Designs</th>
                  <th className="py-3 px-4">Incidents</th>
                  <th className="py-3 px-4 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {entries.map((row, idx) => {
                  const xp =
                    period === "weekly"
                      ? row.weeklyXp
                      : period === "monthly"
                      ? row.monthlyXp
                      : row.totalXp;
                  const username = row.user?.profile?.username;
                  return (
                    <tr key={row.id} className="hover:bg-slate-900/50">
                      <td className="py-3.5 px-4 font-mono font-bold text-white">
                        {idx === 0 ? (
                          <span className="text-amber-400 flex items-center gap-1">
                            <Medal className="h-4 w-4" /> #1
                          </span>
                        ) : (
                          `#${idx + 1}`
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {username ? (
                          <Link href={`/u/${username}`} className="font-semibold text-white hover:text-indigo-400">
                            {row.user?.name || username}
                          </Link>
                        ) : (
                          <span className="font-semibold text-white">
                            {row.user?.name || row.user?.email}
                          </span>
                        )}
                        <div className="text-[11px] text-slate-500">
                          {row.user?.profile?.title || "Systems Engineer"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{row.problemsSolved}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{row.designsCompleted}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">{row.incidentsResolved}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-indigo-400">
                        {xp.toLocaleString()} XP
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        )}

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            Platform Achievements ({achievements.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {achievements.map((a) => (
              <Card key={a.id} className="p-4">
                <Badge variant="purple">{a.category}</Badge>
                <h3 className="mt-2 text-xs font-bold text-white">{a.title}</h3>
                <p className="mt-1 text-[11px] text-slate-400">{a.description}</p>
                <div className="mt-2 font-mono text-[11px] text-amber-300">+{a.xpReward} XP</div>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
