"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Award, Medal } from "lucide-react";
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
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-semibold mb-1.5">
              Engineering Rankings
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
              Global Leaderboard
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              Earn XP by solving architecture challenges, resolving live incidents, and completing courses.
            </p>
          </div>
          <div className="inline-flex gap-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5">
            {(["all", "monthly", "weekly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors ${
                  period === p
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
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
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-zinc-500 font-mono uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Engineer</th>
                  <th className="py-3 px-4">Problems</th>
                  <th className="py-3 px-4">Designs</th>
                  <th className="py-3 px-4">Incidents</th>
                  <th className="py-3 px-4 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {entries.map((row, idx) => {
                  const xp =
                    period === "weekly"
                      ? row.weeklyXp
                      : period === "monthly"
                      ? row.monthlyXp
                      : row.totalXp;
                  const username = row.user?.profile?.username;
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-zinc-900 dark:text-white">
                        {idx === 0 ? (
                          <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Medal className="h-4 w-4" /> #1
                          </span>
                        ) : (
                          `#${idx + 1}`
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {username ? (
                          <Link
                            href={`/u/${username}`}
                            className="font-semibold text-zinc-950 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            {row.user?.name || username}
                          </Link>
                        ) : (
                          <span className="font-semibold text-zinc-950 dark:text-white">
                            {row.user?.name || row.user?.email}
                          </span>
                        )}
                        <div className="text-[11px] text-zinc-500">
                          {row.user?.profile?.title || "Systems Engineer"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                        {row.problemsSolved}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                        {row.designsCompleted}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-zinc-700 dark:text-zinc-300 tabular-nums">
                        {row.incidentsResolved}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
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
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            Platform Achievements ({achievements.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {achievements.map((a) => (
              <Card key={a.id} className="p-4">
                <Badge>{a.category}</Badge>
                <h3 className="mt-2.5 text-xs font-semibold text-zinc-950 dark:text-white">
                  {a.title}
                </h3>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {a.description}
                </p>
                <div className="mt-2.5 font-mono text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  +{a.xpReward} XP
                </div>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
